import { CATEGORIES } from "../data/projects";

export default function SavedIdeas({ ideas, onDelete, onToProject }) {
  if (ideas.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text3)" }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>🔖</div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, marginBottom: 6 }}>No saved ideas yet</div>
        <div style={{ fontSize: 13 }}>Browse Discover and save ideas you like</div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 28, color: "var(--text)", letterSpacing: 0.5, marginBottom: 6 }}>SAVED IDEAS</div>
        <div style={{ fontSize: 14, color: "var(--text3)" }}>{ideas.length} idea{ideas.length !== 1 ? "s" : ""} saved</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 14 }}>
        {ideas.map(idea => {
          const cat = CATEGORIES.find(c => c.id === idea.category);
          const diffColor = idea.difficulty === "Beginner" ? "var(--green)" : idea.difficulty === "Intermediate" ? "var(--amber)" : "var(--red)";
          return (
            <div key={idea.id} className="card" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
              {cat && (
                <div style={{ fontSize: 11, color: cat.color, fontFamily: "var(--font-mono)" }}>{cat.icon} {cat.label.toUpperCase()}</div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span style={{ fontFamily: "var(--font-display)", fontSize: 18, color: "var(--text)", lineHeight: 1.2 }}>{idea.title}</span>
                {idea.difficulty && (
                  <span className="tag" style={{ background: `${diffColor}18`, color: diffColor, border: `1px solid ${diffColor}33`, flexShrink: 0 }}>
                    {idea.difficulty.toUpperCase()}
                  </span>
                )}
              </div>
              {idea.materials?.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  {idea.materials.map(m => (
                    <span key={m} style={{ fontSize: 11, background: "rgba(255,255,255,0.05)", border: "1px solid var(--border)", borderRadius: 4, padding: "2px 7px", color: "var(--text3)" }}>{m}</span>
                  ))}
                </div>
              )}
              <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)" }}>Saved {idea.savedAt}</div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => onToProject(idea)} className="btn btn-amber" style={{ flex: 1, fontSize: 12 }}>+ Make Project</button>
                <button onClick={() => onDelete(idea.id)} className="btn btn-ghost" style={{ fontSize: 12 }}>Remove</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
