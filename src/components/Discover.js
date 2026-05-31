import { useState } from "react";
import { CATEGORIES, SAMPLE_IDEAS } from "../data/projects";

export default function Discover({ onSaveIdea, onAddProject }) {
  const [selectedCat, setSelectedCat] = useState("electronics");
  const [loading, setLoading] = useState(false);
  const [aiIdeas, setAiIdeas] = useState(null);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState({});

  const cat = CATEGORIES.find(c => c.id === selectedCat);
  const ideas = aiIdeas || SAMPLE_IDEAS[selectedCat] || [];

  async function generateIdeas() {
    setLoading(true);
    setError(null);
    setAiIdeas(null);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: `Generate 3 creative maker project ideas for the category: "${cat.label}".
Return ONLY a JSON array (no markdown, no explanation) with this shape:
[{"title":"...","difficulty":"Beginner|Intermediate|Advanced","time":"...","materials":["...","..."],"description":"one sentence description"}]
Be creative, specific, and practical. Vary the difficulty levels.`
          }]
        })
      });
      const data = await res.json();
      const text = data.content?.find(b => b.type === "text")?.text || "[]";
      const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
      setAiIdeas(parsed);
    } catch (e) {
      setError("Couldn't generate ideas. Check your connection and try again.");
    }
    setLoading(false);
  }

  function handleSave(idea) {
    const withCat = { ...idea, category: selectedCat };
    onSaveIdea(withCat);
    setSaved(s => ({ ...s, [idea.title]: true }));
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 28, color: "var(--text)", letterSpacing: 0.5, marginBottom: 6 }}>DISCOVER</div>
        <div style={{ fontSize: 14, color: "var(--text3)" }}>Browse ideas or generate new ones with AI</div>
      </div>

      {/* Category selector */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {CATEGORIES.map(c => (
          <button key={c.id} onClick={() => { setSelectedCat(c.id); setAiIdeas(null); setSaved({}); }} className="btn" style={{
            border: selectedCat === c.id ? `1.5px solid ${c.color}` : "1.5px solid var(--border)",
            background: selectedCat === c.id ? `${c.color}18` : "transparent",
            color: selectedCat === c.id ? c.color : "var(--text3)",
            fontSize: 13, padding: "7px 14px",
          }}>{c.icon} {c.label}</button>
        ))}
      </div>

      {/* Generate button */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <span style={{ fontSize: 12, color: "var(--text3)", fontFamily: "var(--font-mono)" }}>
          {aiIdeas ? "✨ AI-generated" : "Sample ideas"} · {cat?.label}
        </span>
        <button onClick={generateIdeas} disabled={loading} className="btn" style={{
          background: `${cat?.color}18`, border: `1.5px solid ${cat?.color}44`,
          color: cat?.color, opacity: loading ? 0.7 : 1, cursor: loading ? "wait" : "pointer",
        }}>
          {loading ? "✨ Generating…" : "✨ Generate with AI"}
        </button>
      </div>

      {error && <div style={{ color: "var(--red)", fontSize: 13, fontFamily: "var(--font-mono)" }}>{error}</div>}

      {/* Ideas grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 14 }}>
        {ideas.map((idea, i) => (
          <IdeaCard
            key={i}
            idea={idea}
            catColor={cat?.color}
            isSaved={saved[idea.title]}
            onSave={() => handleSave(idea)}
            onAdd={() => onAddProject({ ...idea, category: selectedCat })}
          />
        ))}
      </div>
    </div>
  );
}

function IdeaCard({ idea, catColor, isSaved, onSave, onAdd }) {
  const diffColor = idea.difficulty === "Beginner" ? "var(--green)" : idea.difficulty === "Intermediate" ? "var(--amber)" : "var(--red)";

  return (
    <div className="card" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <span style={{ fontFamily: "var(--font-display)", fontSize: 18, color: "var(--text)", lineHeight: 1.2, letterSpacing: 0.3 }}>{idea.title}</span>
        <span className="tag" style={{ background: `${diffColor}18`, color: diffColor, border: `1px solid ${diffColor}33`, flexShrink: 0 }}>
          {idea.difficulty?.toUpperCase()}
        </span>
      </div>

      {idea.description && <p style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.5 }}>{idea.description}</p>}

      <div style={{ fontSize: 12, color: "var(--text3)", fontFamily: "var(--font-mono)" }}>
        {idea.time && <span>⏱ {idea.time}</span>}
      </div>

      {idea.materials?.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          {idea.materials.map(m => (
            <span key={m} style={{ fontSize: 11, background: "rgba(255,255,255,0.05)", border: "1px solid var(--border)", borderRadius: 4, padding: "2px 7px", color: "var(--text3)" }}>{m}</span>
          ))}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
        <button onClick={onSave} disabled={isSaved} className="btn btn-ghost" style={{ flex: 1, fontSize: 12, opacity: isSaved ? 0.5 : 1 }}>
          {isSaved ? "🔖 Saved" : "🔖 Save Idea"}
        </button>
        <button onClick={onAdd} className="btn btn-amber" style={{ flex: 1, fontSize: 12 }}>
          + Add Project
        </button>
      </div>
    </div>
  );
}
