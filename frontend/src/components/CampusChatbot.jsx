import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

import { getChatSuggestions, sendChatMessage } from "../services/chatService";

const MAX_MESSAGE_LENGTH = 1000;

const ROLE_LABELS = {
  admin: "Admin Assistant",
  teacher: "Faculty Assistant",
  student: "Student Assistant",
  guest: "CampusFlow Help",
};

const FALLBACK_WELCOME =
  "Hi! I am the CampusFlow Assistant. Ask me a question to get started.";

let localMessageCounter = 0;
function createMessageId(prefix) {
  localMessageCounter += 1;
  return `${prefix}-${localMessageCounter}`;
}

export default function CampusChatbot({
  role = "guest",
  currentPage = "Login",
  allowedPages = [],
  onNavigate = null,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [sending, setSending] = useState(false);
  const [errorText, setErrorText] = useState("");

  const [conversationId, setConversationId] = useState(null);
  const [guestSessionToken, setGuestSessionToken] = useState(null);
  const [welcomeMessage, setWelcomeMessage] = useState(FALLBACK_WELCOME);
  const [suggestions, setSuggestions] = useState([]);
  const [messages, setMessages] = useState([]);

  const messagesEndRef = useRef(null);

  function canNavigateTo(page) {
    return (
      Boolean(page) &&
      Array.isArray(allowedPages) &&
      allowedPages.includes(page) &&
      typeof onNavigate === "function"
    );
  }

  function handleNavigate(page) {
    if (!canNavigateTo(page)) {
      return;
    }
    onNavigate(page);
  }

  function handleResetConversation() {
    setConversationId(null);
    setGuestSessionToken(null);
    setMessages([]);
    setErrorText("");
  }

  // Load role-appropriate starter prompts when role changes.
  useEffect(() => {
    let cancelled = false;
    async function loadSuggestions() {
      try {
        const data = await getChatSuggestions();
        if (!cancelled) {
          setConversationId(null);
          setGuestSessionToken(null);
          setMessages([]);
          setErrorText("");
          setWelcomeMessage(data.welcome_message || FALLBACK_WELCOME);
          setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
        }
      } catch {
        if (!cancelled) {
          setConversationId(null);
          setGuestSessionToken(null);
          setMessages([]);
          setErrorText("");
          setWelcomeMessage(FALLBACK_WELCOME);
          setSuggestions([]);
        }
      }
    }

    loadSuggestions();
    return () => {
      cancelled = true;
    };
  }, [role]);

  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, messages, sending]);

  async function submitPrompt(rawText) {
    const trimmed = rawText.trim();
    if (!trimmed || sending) {
      return;
    }

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setErrorText(
        `Messages cannot exceed ${MAX_MESSAGE_LENGTH} characters.`
      );
      return;
    }

    setErrorText("");
    setInputValue("");

    const userMsg = {
      id: createMessageId("u"),
      sender: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setSending(true);

    try {
      const data = await sendChatMessage({
        message: trimmed,
        conversationId,
        guestSessionToken,
        currentPage,
      });

      if (data.conversation_id) {
        setConversationId(data.conversation_id);
      }
      if (data.guest_session_token) {
        setGuestSessionToken(data.guest_session_token);
      }

      const validatedNavPage = canNavigateTo(data.navigation_page)
        ? data.navigation_page
        : null;

      const botMsg = {
        id: createMessageId("a"),
        sender: "assistant",
        text: data.reply,
        navigationPage: validatedNavPage,
        navigationLabel: validatedNavPage
          ? data.navigation_label || `Go to ${validatedNavPage}`
          : null,
        followUps: Array.isArray(data.follow_up_prompts)
          ? data.follow_up_prompts
          : [],
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setErrorText(
        err.message || "Unable to reach the assistant right now."
      );
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    submitPrompt(inputValue);
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitPrompt(inputValue);
    }
  }

  const roleBadgeLabel = ROLE_LABELS[role] || ROLE_LABELS.guest;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {isOpen && (
        <section
          aria-label="CampusFlow AI Assistant"
          className="mb-3 flex h-[520px] max-h-[80vh] w-[350px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-[395px]"
        >
          {/* Header */}
          <header className="flex items-center justify-between border-b border-slate-100 bg-slate-950 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                <Sparkles size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold leading-tight">
                  CampusFlow AI
                </h3>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-indigo-300">
                  <ShieldCheck size={12} />
                  <span>{roleBadgeLabel}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleResetConversation}
                title="Start new conversation"
                aria-label="Start new conversation"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <RotateCcw size={16} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close assistant"
                aria-label="Close assistant"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4">
            {/* Welcome Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs leading-5 text-slate-700 shadow-xs">
              <p>{welcomeMessage}</p>

              {messages.length === 0 && suggestions.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {suggestions.map((promptText) => (
                    <button
                      key={promptText}
                      type="button"
                      disabled={sending}
                      onClick={() => submitPrompt(promptText)}
                      className="rounded-full border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-left text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
                    >
                      {promptText}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-5 whitespace-pre-wrap ${
                    msg.sender === "user"
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-800 shadow-xs"
                  }`}
                >
                  {msg.text}

                  {msg.sender === "assistant" &&
                    canNavigateTo(msg.navigationPage) && (
                      <div className="mt-2.5 border-t border-slate-100 pt-2">
                        <button
                          type="button"
                          onClick={() => handleNavigate(msg.navigationPage)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100"
                        >
                          {msg.navigationLabel}
                          <ArrowUpRight size={13} />
                        </button>
                      </div>
                    )}
                </div>

                {msg.sender === "assistant" &&
                  Array.isArray(msg.followUps) &&
                  msg.followUps.length > 0 && (
                    <div className="mt-1.5 flex max-w-[90%] flex-wrap gap-1.5">
                      {msg.followUps.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          disabled={sending}
                          onClick={() => submitPrompt(chip)}
                          className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700 disabled:opacity-50"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            ))}

            {sending && (
              <div className="flex items-start">
                <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-500 shadow-xs">
                  Thinking...
                </div>
              </div>
            )}

            {errorText && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{errorText}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleFormSubmit}
            className="border-t border-slate-200 bg-white p-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                rows={1}
                maxLength={MAX_MESSAGE_LENGTH}
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask CampusFlow AI..."
                disabled={sending}
                className="max-h-24 min-h-[40px] flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 disabled:bg-slate-50"
              />
              <button
                type="submit"
                disabled={sending || !inputValue.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <Send size={16} />
              </button>
            </div>
            {inputValue.length >= 800 && (
              <p className="mt-1 text-right text-[10px] text-slate-400">
                {inputValue.length} / {MAX_MESSAGE_LENGTH}
              </p>
            )}
          </form>
        </section>
      )}

      {/* Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Close CampusFlow AI Assistant" : "Open CampusFlow AI Assistant"}
        className="flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-indigo-700 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-indigo-500/30"
      >
        {isOpen ? <X size={19} /> : <MessageSquare size={19} />}
        <span className="hidden sm:inline">
          {isOpen ? "Close AI" : "Ask CampusFlow"}
        </span>
      </button>
    </div>
  );
}
