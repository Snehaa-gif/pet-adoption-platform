// Emails sent by the platform: welcome, new listings, application and visit updates
const settings = require("../config/settings");
const User = require("../models/User");
const { sendInBackground } = require("./sendEmail");

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Simple branded email layout. `lines` are plain text paragraphs; `button` is { label, path }
function layout({ heading, lines, button }) {
  const link = button ? `${settings.clientUrl}${button.path}` : null;
  const html = `
  <div style="background:#fff7ed;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#1f2937">
    <div style="max-width:560px;margin:auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #fed7aa">
      <div style="background:#f97316;color:#fff;padding:16px 24px;font-size:20px;font-weight:bold">🐾 PawHaven</div>
      <div style="padding:24px">
        <h2 style="margin:0 0 12px;font-size:20px">${escapeHtml(heading)}</h2>
        ${lines.map((line) => `<p style="margin:0 0 12px;line-height:1.5">${escapeHtml(line)}</p>`).join("")}
        ${link ? `<p style="margin:20px 0 0"><a href="${link}" style="background:#f97316;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">${escapeHtml(button.label)}</a></p>` : ""}
      </div>
    </div>
    <p style="text-align:center;font-size:12px;color:#9ca3af">You can change which emails you get under Dashboard → Profile.</p>
  </div>`;
  const text = [heading, "", ...lines, link ? `\n${button.label}: ${link}` : ""].join("\n");
  return { html, text };
}

function notify(to, subject, content) {
  if (!to) return;
  sendInBackground({ to, subject, ...layout(content) });
}

const STATUS_TEXT = {
  submitted: "has been received",
  under_review: "is being reviewed",
  info_requested: "needs some more information from you",
  meet_scheduled: "has a meet-and-greet scheduled",
  approved: "has been approved 🎉",
  rejected: "was not successful this time",
  withdrawn: "was withdrawn",
};

module.exports = {
  welcome(user) {
    const roleLine = {
      adopter: "Browse pets, save your favourites and apply to adopt when you find the one.",
      shelter: "Start by listing the pets in your care. Adopters can then apply, message you and book visits.",
      foster: "List the pets you are fostering, post progress updates and coordinate with shelters.",
    }[user.role];
    notify(user.email, "Welcome to PawHaven", {
      heading: `Welcome, ${user.name}!`,
      lines: [roleLine],
      button: { label: "Go to your dashboard", path: "/dashboard" },
    });
  },

  // Tell people who opted in that a new pet matching their preferences was listed
  async newListing(pet, owner) {
    const filter = { notifyNewListings: true, _id: { $ne: owner._id }, role: { $ne: "shelter" } };
    const users = await User.find(filter).select("email name preferredSpecies").limit(500).lean();
    const recipients = users.filter((u) => !u.preferredSpecies?.length || u.preferredSpecies.includes(pet.species));
    for (const user of recipients) {
      notify(user.email, `New ${pet.species} for adoption: ${pet.name}`, {
        heading: `Meet ${pet.name}`,
        lines: [
          `${owner.name} just listed ${pet.name}, a ${pet.breed} in ${pet.city}.`,
          pet.description ? pet.description.slice(0, 200) : "",
        ].filter(Boolean),
        button: { label: `See ${pet.name}`, path: `/pets/${pet._id}` },
      });
    }
    return recipients.length;
  },

  newApplication(application, pet, owner, applicant) {
    notify(owner.email, `New adoption application for ${pet.name}`, {
      heading: `${applicant.name} applied to adopt ${pet.name}`,
      lines: [`Reason: ${application.details.reason.slice(0, 300)}`],
      button: { label: "Review the application", path: "/dashboard/applications" },
    });
  },

  applicationStatus(application, pet, applicant, note) {
    if (applicant.notifyApplicationUpdates === false) return;
    const lines = [`Your application to adopt ${pet.name} ${STATUS_TEXT[application.status]}.`];
    if (application.status === "info_requested" && application.infoRequest) lines.push(`The shelter asks: ${application.infoRequest}`);
    if (application.status === "meet_scheduled" && application.meeting?.at) {
      lines.push(`When: ${new Date(application.meeting.at).toUTCString()}`);
      if (application.meeting.place) lines.push(`Where: ${application.meeting.place}`);
    }
    if (note) lines.push(note);
    notify(applicant.email, `Application update: ${pet.name}`, {
      heading: "Your application was updated",
      lines,
      button: { label: "View your application", path: "/dashboard/applications" },
    });
  },

  applicationAnswered(application, pet, owner, applicant) {
    notify(owner.email, `${applicant.name} answered your question about ${pet.name}`, {
      heading: "New information on an application",
      lines: [application.infoResponse],
      button: { label: "Open the application", path: "/dashboard/applications" },
    });
  },

  visitRequested(visit, pet, owner, visitor) {
    notify(owner.email, `Visit request for ${pet.name}`, {
      heading: `${visitor.name} would like to visit ${pet.name}`,
      lines: [`Requested for: ${new Date(visit.requestedFor).toUTCString()}`, visit.note || ""].filter(Boolean),
      button: { label: "Confirm or decline", path: "/dashboard/visits" },
    });
  },

  visitUpdated(visit, pet, visitor) {
    notify(visitor.email, `Your visit to meet ${pet.name} was ${visit.status}`, {
      heading: `Visit ${visit.status}`,
      lines: [`Date: ${new Date(visit.requestedFor).toUTCString()}`, visit.response || ""].filter(Boolean),
      button: { label: "See your visits", path: "/dashboard/visits" },
    });
  },

  fosterAssigned(pet, foster, owner) {
    notify(foster.email, `${owner.name} placed ${pet.name} in your foster care`, {
      heading: `${pet.name} is now in your care`,
      lines: ["Post progress updates from your dashboard so the shelter can follow along."],
      button: { label: "Open fostering", path: "/dashboard/fostering" },
    });
  },
};
