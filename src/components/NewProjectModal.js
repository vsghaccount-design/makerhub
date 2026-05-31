import { useState } from "react";
import { CATEGORIES, STATUSES, SUB_CHAT_SUGGESTIONS } from "../data/projects";

export default function NewProjectModal({ onClose, onSave }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("electronics");
  const [difficulty, setDifficulty] = useState("Beginner");
  const [status, setStatus] = useState("Not Started");
  const [priority, setPriority] = useState("Medium");
  const [budgetTotal, setBudgetTotal] = useState("");
  const [notes, setNotes] = useState("");
  const [stepsText, setStepsText] = useState("");

  const cat = CATEGORIES.find(c => c.id === category);
  const suggestedSubChats = SUB_CHAT_SUGGESTIONS[category] || [];

  function save() {
    if (!title.trim()) return;
    const project = {
      id: `proj_${Date.now()}`,
      title: title.trim(),
      category,
      difficulty,
      status,
      priority,
      budget: { total: parseFloat(budgetTotal) || 0, spent: 0 },
      notes: notes.trim(),
      materials: [],
      steps: stepsText.split("\n").map(s => s.trim()).filter(Boolean).map(text => ({ text, done: false })),
      subChats: suggestedSubChats.slice(0, 3),
      createdAt: new Date().toISOString().split("T")[0],
      updatedAt: new Date().toISOString().split("T")[0],
    };
    onSave(project);
    onClose();
  }

  const inputStyle = {
    width: "100%", background: "var(--bg3)", border: "1px solid var(--border)",
    borderRadius: 8, color: "var(--text)", padding: "10px 14px", fontSize: 14,
    outline: "none", fontFamily: "var(--font-body)",
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 200,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{
        background: "var(--bg2)", border: "1px solid var(--border2)", borderRadius: 14,
        width: "100%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto",
        padding: 28, display: "flex", flexDirection: "column", gap: 18,
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 24, color: "var(--text)", letterSpacing: 0.5 }}>NEW PROJECT</span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text3)", fontSize: 20, cursor: "pointer" }}>✕</button>
        </div>

        {/* Title */}
        <div>
          <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)", marginBottom: 8 }}>PROJECT NAME</div>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="What are you building?" style={inputStyle} autoFocus />
        </div>

        {/* Category */}
        <div>
          <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)", marginBottom: 8 }}>CATEGORY</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {CATEGORIES.map(c => (
              <button key={c.id} onClick={() => setCategory(c.id)} className="btn" style={{
                border: category === c.id ? `1.5px solid ${c.color}` : "1.5px solid var(--border)",
                background: category === c.id ? `${c.color}18` : "transparent",
                color: category === c.id ? c.color : "var(--text3)", fontSize: 12, padding: "6px 12px",
              }}>{c.icon} {c.label}</button>
            ))}
          </div>
        </div>

        {/* Difficulty + Priority */}
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)", marginBottom: 8 }}>DIFFICULTY</div>
            <div style={{ display: "flex", gap: 6 }}>
              {["Beginner", "Intermediate", "Advanced"].map(d => (
                <button key={d} onClick={() => setDifficulty(d)} className="btn" style={{
                  flex: 1, border: difficulty === d ? `1.5px solid ${cat?.color}` : "1.5px solid var(--border)",
                  background: difficulty === d ? `${cat?.color}18` : "transparent",
                  color: difficulty === d ? cat?.color : "var(--text3)", fontSize: 11, padding: "6px 4px",
                }}>{d}</button>
              ))}
            </div>
          </div>
        </div>

        {/* Status + Priority */}
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)", marginBottom: 8 }}>STATUS</div>
            <select value={status} onChange={e => setStatus(e.target.value)} style={{ ...inputStyle, cursor: "pointer" }}>
              {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)", marginBottom: 8 }}>PRIORITY</div>
            <select value={priority} onChange={e => setPriority(e.target.value)} style={{ ...inputStyle, cursor: "pointer" }}>
              {["High", "Medium", "Low"].map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>

        {/* Budget */}
        <div>
          <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)", marginBottom: 8 }}>BUDGET ($)</div>
          <input type="number" value={budgetTotal} onChange={e => setBudgetTotal(e.target.value)} placeholder="0" style={inputStyle} />
        </div>

        {/* Steps */}
        <div>
          <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)", marginBottom: 8 }}>STEPS (one per line)</div>
          <textarea
            value={stepsText}
            onChange={e => setStepsText(e.target.value)}
            placeholder={"Plan the project\nGather materials\nBegin build"}
            rows={4}
            style={{ ...inputStyle, resize: "vertical" }}
          />
        </div>

        {/* Notes */}
        <div>
          <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)", marginBottom: 8 }}>NOTES (optional)</div>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any details, ideas, links…" rows={3} style={{ ...inputStyle, resize: "vertical" }} />
        </div>

        <button onClick={save} className="btn" style={{
          background: `${cat?.color}22`, border: `1.5px solid ${cat?.color}66`,
          color: cat?.color, padding: "13px 0", fontSize: 15,
          fontFamily: "var(--font-display)", letterSpacing: 1,
        }}>CREATE PROJECT</button>
      </div>
    </div>
  );
}
