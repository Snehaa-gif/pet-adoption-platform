import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../context/ToastContext.jsx";
import { api } from "../lib/api.js";
import { Modal, Spinner } from "./ui.jsx";

/** Send a first message to a shelter or foster parent, then open the conversation */
function ContactModal({ open, onClose, recipient, pet }) {
  const [body, setBody] = useState(pet ? `Hi ${recipient?.name}, I'm interested in ${pet.name}. ` : `Hi ${recipient?.name}, `);
  const [sending, setSending] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  const send = async (event) => {
    event.preventDefault();
    setSending(true);
    try {
      const { conversationId } = await api("/conversations", { method: "POST", body: { recipientId: recipient._id, petId: pet?._id, body } });
      toast("Message sent");
      navigate(`/messages/${conversationId}`);
    } catch (err) {
      toast(err.message, "error");
      setSending(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Message ${recipient?.name || ""}`}>
      <form onSubmit={send} className="space-y-4">
        <textarea className="input" rows={5} required maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} aria-label="Message" />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={sending || !body.trim()}>{sending && <Spinner className="h-4 w-4" />}Send message</button>
        </div>
      </form>
    </Modal>
  );
}

export default ContactModal;
