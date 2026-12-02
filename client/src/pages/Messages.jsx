import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PetPhoto } from "../components/PetCard.jsx";
import { Avatar, EmptyState, ErrorNote, Loading, Spinner } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { api } from "../lib/api.js";
import { formatDate, ROLE_LABEL, timeAgo } from "../lib/format.js";

const POLL_MS = 5000; // new messages are checked every 5 seconds

/** One conversation: messages and a reply box */
function Thread({ id, onActivity }) {
  const { user } = useAuth();
  const toast = useToast();
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const lastAt = useRef(null);

  const loadNew = useCallback(async () => {
    const data = await api(`/conversations/${id}/messages`, { params: { after: lastAt.current } });
    setConversation(data.conversation);
    if (data.messages.length) {
      setMessages((current) => {
        const seen = new Set(current.map((m) => m._id));
        return [...current, ...data.messages.filter((m) => !seen.has(m._id))];
      });
      lastAt.current = data.messages.at(-1).createdAt;
      onActivity();
    }
  }, [id, onActivity]);

  useEffect(() => {
    setMessages([]);
    setConversation(null);
    setError(null);
    lastAt.current = null;
    loadNew().catch(setError);
    const timer = setInterval(() => loadNew().catch(() => {}), POLL_MS);
    return () => clearInterval(timer);
  }, [loadNew]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const send = async (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      await api(`/conversations/${id}/messages`, { method: "POST", body: { body: text } });
      setText("");
      await loadNew();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSending(false);
    }
  };

  if (error) return <div className="p-6"><ErrorNote error={error} /></div>;
  if (!conversation) return <Loading />;
  const other = conversation.participants.find((p) => p._id !== user._id);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-stone-100 p-4">
        <Link to="/messages" className="btn-ghost px-2 md:hidden" aria-label="Back to conversations">←</Link>
        <Avatar name={other?.name} />
        <div className="min-w-0 flex-1">
          <Link to={other?.role !== "adopter" ? `/profiles/${other?._id}` : "#"} className="font-extrabold hover:text-orange-600">{other?.name}</Link>
          <p className="truncate text-xs text-stone-500">
            {ROLE_LABEL[other?.role]}{other?.city ? ` · ${other.city}` : ""}{other?.phone ? ` · ${other.phone}` : ""}
          </p>
        </div>
        {conversation.pet && (
          <Link to={`/pets/${conversation.pet._id}`} className="flex items-center gap-2 rounded-full bg-orange-50 py-1 pl-1 pr-3 text-sm font-bold">
            <PetPhoto pet={conversation.pet} className="h-8 w-8 rounded-full text-base" />
            {conversation.pet.name}
          </Link>
        )}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto bg-orange-50/30 p-4" aria-live="polite">
        {messages.map((m, i) => {
          const mine = m.sender === user._id;
          const newDay = i === 0 || new Date(m.createdAt).toDateString() !== new Date(messages[i - 1].createdAt).toDateString();
          return (
            <div key={m._id}>
              {newDay && <p className="my-3 text-center text-xs font-bold text-stone-400">{formatDate(m.createdAt)}</p>}
              <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm shadow-sm ${mine ? "rounded-br-md bg-orange-500 text-white" : "rounded-bl-md bg-white"}`}>
                  <p className="whitespace-pre-line">{m.body}</p>
                  <p className={`mt-1 text-[10px] ${mine ? "text-orange-100" : "text-stone-400"}`}>
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                    {mine && (m.readAt ? " · Seen" : " · Sent")}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="flex gap-2 border-t border-stone-100 p-3">
        <textarea
          className="input min-h-[44px] flex-1 resize-none"
          rows={1}
          maxLength={2000}
          placeholder="Write a message..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) send(e);
          }}
          aria-label="Message"
        />
        <button type="submit" className="btn-primary" disabled={sending || !text.trim()}>{sending ? <Spinner className="h-4 w-4" /> : "Send"}</button>
      </form>
    </div>
  );
}

function Messages() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState(null);
  const [error, setError] = useState(null);

  const loadList = useCallback(() => {
    api("/conversations").then((d) => setConversations(d.conversations)).catch(setError);
  }, []);
  useEffect(() => {
    loadList();
    const timer = setInterval(loadList, POLL_MS * 3);
    return () => clearInterval(timer);
  }, [loadList]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-extrabold">Messages</h1>
      <ErrorNote error={error} onRetry={loadList} />
      {conversations?.length === 0 && !id ? (
        <div className="mt-6">
          <EmptyState icon="💬" title="No messages yet" text={user.role === "adopter" ? "Open a pet's page and press “Message shelter” to start a conversation." : "When adopters contact you, their messages appear here."} action={<Link to="/pets" className="btn-primary">Browse pets</Link>} />
        </div>
      ) : (
        <div className="card mt-6 grid h-[70vh] min-h-[480px] overflow-hidden md:grid-cols-[320px_1fr]">
          <aside className={`overflow-y-auto border-r border-stone-100 ${id ? "hidden md:block" : ""}`} aria-label="Conversations">
            {!conversations && <Loading />}
            <ul>
              {conversations?.map((c) => (
                <li key={c._id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/messages/${c._id}`)}
                    className={`flex w-full items-center gap-3 border-b border-stone-50 p-4 text-left transition hover:bg-orange-50 ${c._id === id ? "bg-orange-50" : ""}`}
                  >
                    <Avatar name={c.other?.name} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={`truncate ${c.unread ? "font-extrabold" : "font-bold"}`}>{c.other?.name || "Former user"}</span>
                        <span className="shrink-0 text-[11px] text-stone-400">{timeAgo(c.lastMessageAt)}</span>
                      </span>
                      {c.pet && <span className="block truncate text-xs font-bold text-orange-600">About {c.pet.name}</span>}
                      <span className={`block truncate text-sm ${c.unread ? "text-stone-800" : "text-stone-500"}`}>{c.lastMessage}</span>
                    </span>
                    {c.unread > 0 && <span className="rounded-full bg-orange-500 px-2 py-0.5 text-xs font-bold text-white">{c.unread}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </aside>
          <section className={`min-h-0 ${id ? "" : "hidden md:flex md:items-center md:justify-center"}`}>
            {id ? <Thread key={id} id={id} onActivity={loadList} /> : <p className="text-stone-400">Choose a conversation</p>}
          </section>
        </div>
      )}
    </div>
  );
}

export default Messages;
