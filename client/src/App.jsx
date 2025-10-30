import React, { useState, useRef, useEffect } from "react";

const SERVER_URL = "http://localhost:5174";

export default function App() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi — I'm MindMirror. What's on your mind today? Share a sentence about how you're feeling.",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollerRef = useRef(null);

  useEffect(() => {
    scrollerRef.current?.scrollTo({
      top: scrollerRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  async function sendMessage() {
    const text = input.trim();
    if (!text || sending) return;
    setInput("");
    setSending(true);

    const newMessages = [...messages, { role: "user", content: text }];
    setMessages(newMessages);

    try {
      const res = await fetch(`${SERVER_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I ran into an issue reaching the server. Please try again in a moment.",
        },
      ]);
      console.error(err);
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="wrap">
      <div className="bg-orbs">
        <div className="orb orb1"></div>
        <div className="orb orb2"></div>
        <div className="orb orb3"></div>
      </div>

      <header className="header">
        <div className="logo-container">
          <span className="mirror-icon">🪞</span>
          <h1>MindMirror</h1>
        </div>
        <p>Gentle questions for emotional clarity</p>
      </header>

      <main className="chat">
        <div className="chatBox" ref={scrollerRef}>
          {messages.map((m, i) => (
            <div
              key={i}
              className={`bubble-wrapper ${
                m.role === "assistant" ? "left" : "right"
              }`}
            >
              {m.role === "assistant" && <div className="avatar">🪞</div>}
              <div className={`bubble ${m.role}`}>{m.content}</div>
              {m.role === "user" && (
                <div className="avatar user-avatar">You</div>
              )}
            </div>
          ))}
          {sending && (
            <div className="bubble-wrapper left">
              <div className="avatar">🪞</div>
              <div className="bubble assistant typing">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          )}
        </div>

        <div className="composer">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Share what's on your mind..."
            disabled={sending}
          />
          <button onClick={sendMessage} disabled={sending || !input.trim()}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </div>
      </main>

      <footer className="foot">
        <span>Your conversations are private and secure</span>
      </footer>
    </div>
  );
}
