import { useState, useEffect, useRef } from "react";
import { CATEGORIES, STATUSES, SUB_CHAT_SUGGESTIONS } from "../data/projects";
import { saveChatHistory, getChatHistory } from "../firebase/db";

const PRIORITY_COLORS = { High: "#F4A035", Medium: "#5B8FBF", Low: "#6B6455" };
const STATUS_COLORS = { "Not Started": "#6B6455", "In Progress": "#F4A035", "On Hold": "#5B8FBF", "Complete": "#6BAF7A" };

function buildProjectContext(project, chatKey) {
  const cat = CATEGORIES.find(c => c.id === project.category);
  const done = (project.steps || []).filter(s => s.done).length;
  const area = chatKey === "overview" ? "the full project" : `the "${chatKey}" aspect`;
  return `You are a helpful maker/builder assistant embedded in MakerHub, a personal project tracking app. 

You are currently helping with: "${project.title}" (${cat?.label || project.category} project)
Status: ${project.status} | Difficulty: ${project.difficulty} | Priority: ${project.priority}
Budget: $${project.budget?.spent || 0} spent of $${project.budget?.total || 0}
Progress: ${done}/${(project.steps || []).length} steps complete

Notes: ${project.notes || "None"}

Materials: ${(project.materials || []).map(m => `${m.name}${m.have ? " (have it)" : " (need it)"}${m.cost ? ` - $${m.cost}` : ""}`).join(", ") || "None listed"}

Steps:
${(project.steps || []).map((s, i) => `${i + 1}. [${s.done ? "✓" : " "}] ${s.text}`).join("\n") || "No steps yet"}

You are focused on ${area}. Give practical, specific advice. Keep responses concise but complete. If the user asks you to add steps, materials, or update notes, describe exactly what to add/change so they can do it themselves (you cannot directly modify the app). Be encouraging and maker-focused.`;
}

export default function ProjectDetail({ project, onBack, onSave, onDelete }) {
  const [activeTab, setActiveTab] = useState("steps");
  const [chatKey, setChatKey] = useState("overview");
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [editNotes, setEditNotes] = useState(false);
  const [notesVal, setNotesVal] = useState(project.notes || "");
  const [newStep, setNewStep] = useState("");
  const [newMaterial, setNewMaterial] = useState({ name: "", cost: "", have: false, link: "" });
  const [showAddMaterial, setShowAddMaterial] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [customSubChat, setCustomSubChat] = useState("");
  const [subChats, setSubChats] = useState(project.subChats || []);
  const chatEndRef = useRef(null);

  const cat = CATEGORIES.find(c => c.id === project.category);
  const done = (project.steps || []).filter(s => s.done).length;
  const pct = project.steps?.length ? Math.round((done / project.steps.length) * 100) : 0;

  useEffect(() => {
    if (chatOpen) {
      loadChatHistory();
    }
  }, [chatKey, chatOpen]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadChatHistory = async () => {
    try {
      const hist = await getChatHistory(project.id, chatKey);
      setMessages(hist);
    } catch (e) {
      setMessages([]);
    }
  };

  const sendMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = { role: "user", content: chatInput.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setChatInput("");
    setChatLoading(true);

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: buildProjectContext(project, chatKey),
          messages: newMessages,
        }),
      });
      const data = await res.json();
      const reply = data.content?.find(b => b.type === "text")?.text || "Sorry, I couldn't get a response.";
      const assistantMsg = { role: "assistant", content: reply };
      const finalMessages = [...newMessages, assistantMsg];
      setMessages(finalMessages);
      try { await saveChatHistory(project.id, chatKey, finalMessages); } catch (e) {}
    } catch (e) {
      setMessages(prev => [...prev, { role: "assistant", content: "Connection error. Check your setup and try again." }]);
    }
    setChatLoading(false);
  };

  const toggleStep = (i) => {
    const steps = [...(project.steps || [])];
    steps[i] = { ...steps[i], done: !steps[i].done };
    onSave({ ...project, steps });
  };

  const addStep = () => {
    if (!newStep.trim()) return;
    const steps = [...(project.steps || []), { text: newStep.trim(), done: false }];
    onSave({ ...project, steps });
    setNewStep("");
  };

  const addMaterial = () => {
    if (!newMaterial.name.trim()) return;
    const materials = [...(project.materials || []), { ...newMaterial, cost: parseFloat(newMaterial.cost) || 0 }];
    onSave({ ...project, materials });
    setNewMaterial({ name: "", cost: "", have: false, link: "" });
    setShowAddMaterial(false);
  };

  const toggleMaterialHave = (i) => {
    const materials = [...(project.materials || [])];
    materials[i] = { ...materials[i], have: !materials[i].have };
    onSave({ ...project, materials });
  };

  const addSubChat = (name) => {
    if (!name.trim() || subChats.includes(name)) return;
    const updated = [...subChats, name];
    setSubChats(updated);
    onSave({ ...project, subChats: updated });
    setCustomSubChat("");
  };

  const copyContextForClaude = () => {
    const ctx = `# MakerHub Project Export for Claude\n\n${buildProjectContext(project, "overview")}\n\nSubchats: ${subChats.join(", ")}`;
    navigator.clipboard.writeText(ctx).catch(() => {});
    alert("Project context copied! Paste into any Claude chat to continue working on this project.");
  };

  const TABS = ["steps", "materials", "budget", "notes", "chat"];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Back + header */}
      <div>
        <button onClick={onBack} className="btn btn-ghost" style={{ fontSize: 12, marginBottom: 16 }}>← Back</button>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 11, color: cat?.color, fontFamily: "var(--font-mono)", marginBottom: 8 }}>
              {cat?.icon} {cat?.label?.toUpperCase()}
            </div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 32, color: "var(--text)", letterSpacing: 0.5, lineHeight: 1.1 }}>
              {project.title}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button onClick={copyContextForClaude} className="btn btn-ghost" style={{ fontSize: 12 }} title="Copy context to use in any Claude chat">
              📋 Copy for Claude
            </button>
            <button onClick={() => setShowDeleteConfirm(true)} className="btn" style={{ background: "rgba(201,107,90,0.1)", border: "1px solid rgba(201,107,90,0.3)", color: "var(--red)", fontSize: 12 }}>
              Delete
            </button>
          </div>
        </div>

        {/* Meta row */}
        <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap", alignItems: "center" }}>
          <select value={project.status} onChange={e => onSave({ ...project, status: e.target.value })} style={{
            background: `${STATUS_COLORS[project.status]}18`, border: `1px solid ${STATUS_COLORS[project.status]}44`,
            color: STATUS_COLORS[project.status], borderRadius: 6, padding: "4px 10px",
            fontSize: 12, fontFamily: "var(--font-mono)", cursor: "pointer", outline: "none",
          }}>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={project.priority || "Medium"} onChange={e => onSave({ ...project, priority: e.target.value })} style={{
            background: `${PRIORITY_COLORS[project.priority || "Medium"]}18`,
            border: `1px solid ${PRIORITY_COLORS[project.priority || "Medium"]}44`,
            color: PRIORITY_COLORS[project.priority || "Medium"],
            borderRadius: 6, padding: "4px 10px", fontSize: 12, fontFamily: "var(--font-mono)", cursor: "pointer", outline: "none",
          }}>
            {["High", "Medium", "Low"].map(p => <option key={p} value={p}>{p} Priority</option>)}
          </select>
          <span style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)" }}>{project.difficulty}</span>
          <span style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)" }}>Updated {project.updatedAt}</span>
        </div>

        {/* Progress */}
        <div style={{ marginTop: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)", marginBottom: 6 }}>
            <span>{done}/{project.steps?.length || 0} steps complete</span><span>{pct}%</span>
          </div>
          <div style={{ height: 5, background: "rgba(255,255,255,0.06)", borderRadius: 99 }}>
            <div style={{ height: "100%", width: `${pct}%`, background: cat?.color || "var(--amber)", borderRadius: 99, transition: "width 0.4s" }} />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 2, borderBottom: "1px solid var(--border)", overflowX: "auto" }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setActiveTab(t)} style={{
            background: "none", border: "none", cursor: "pointer", padding: "10px 14px 8px",
            color: activeTab === t ? "var(--amber)" : "var(--text3)",
            borderBottom: activeTab === t ? "2px solid var(--amber)" : "2px solid transparent",
            fontSize: 13, fontFamily: "var(--font-mono)", whiteSpace: "nowrap", marginBottom: -1,
            textTransform: "uppercase", letterSpacing: 0.05,
          }}>{t}</button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "steps" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {(project.steps || []).map((step, i) => (
            <div key={i} onClick={() => toggleStep(i)} style={{
              display: "flex", alignItems: "flex-start", gap: 12, cursor: "pointer",
              padding: "12px 14px", borderRadius: 8, background: "var(--bg2)",
              border: "1px solid var(--border)", transition: "all 0.15s",
              opacity: step.done ? 0.5 : 1,
            }}>
              <div style={{
                width: 20, height: 20, borderRadius: "50%", flexShrink: 0, marginTop: 1,
                border: step.done ? "none" : `2px solid var(--border2)`,
                background: step.done ? (cat?.color || "var(--green)") : "transparent",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 11, color: "#fff", fontWeight: 700,
              }}>{step.done ? "✓" : ""}</div>
              <span style={{ fontSize: 14, color: "var(--text)", textDecoration: step.done ? "line-through" : "none", lineHeight: 1.5 }}>{step.text}</span>
            </div>
          ))}
          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
            <input
              value={newStep}
              onChange={e => setNewStep(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addStep()}
              placeholder="Add a step…"
              style={{
                flex: 1, background: "var(--bg2)", border: "1px solid var(--border)",
                borderRadius: 8, color: "var(--text)", padding: "10px 14px", fontSize: 13, outline: "none",
              }}
            />
            <button onClick={addStep} className="btn btn-amber">Add</button>
          </div>
        </div>
      )}

      {activeTab === "materials" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {(project.materials || []).map((m, i) => (
            <div key={i} style={{
              display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
              background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8,
            }}>
              <div onClick={() => toggleMaterialHave(i)} style={{
                width: 20, height: 20, borderRadius: 4, flexShrink: 0, cursor: "pointer",
                border: m.have ? "none" : `2px solid var(--border2)`,
                background: m.have ? "var(--green)" : "transparent",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#fff",
              }}>{m.have ? "✓" : ""}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, color: m.have ? "var(--text3)" : "var(--text)", textDecoration: m.have ? "line-through" : "none" }}>{m.name}</div>
                {m.link && <a href={m.link} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: "var(--blue)" }}>🔗 Link</a>}
              </div>
              {m.cost > 0 && <span style={{ fontSize: 12, color: "var(--amber)", fontFamily: "var(--font-mono)" }}>${m.cost}</span>}
            </div>
          ))}
          {showAddMaterial ? (
            <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
              <input value={newMaterial.name} onChange={e => setNewMaterial(m => ({ ...m, name: e.target.value }))} placeholder="Material name" style={{ background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, color: "var(--text)", padding: "8px 12px", fontSize: 13, outline: "none" }} />
              <div style={{ display: "flex", gap: 8 }}>
                <input value={newMaterial.cost} onChange={e => setNewMaterial(m => ({ ...m, cost: e.target.value }))} placeholder="Cost ($)" type="number" style={{ flex: 1, background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, color: "var(--text)", padding: "8px 12px", fontSize: 13, outline: "none" }} />
                <input value={newMaterial.link} onChange={e => setNewMaterial(m => ({ ...m, link: e.target.value }))} placeholder="Link (optional)" style={{ flex: 2, background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 6, color: "var(--text)", padding: "8px 12px", fontSize: 13, outline: "none" }} />
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--text2)", cursor: "pointer" }}>
                <input type="checkbox" checked={newMaterial.have} onChange={e => setNewMaterial(m => ({ ...m, have: e.target.checked }))} />
                Already have it
              </label>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={addMaterial} className="btn btn-amber">Add Material</button>
                <button onClick={() => setShowAddMaterial(false)} className="btn btn-ghost">Cancel</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowAddMaterial(true)} className="btn btn-ghost" style={{ alignSelf: "flex-start" }}>+ Add Material</button>
          )}
        </div>
      )}

      {activeTab === "budget" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {[
              { label: "Budget", value: `$${project.budget?.total || 0}`, key: "total" },
              { label: "Spent", value: `$${project.budget?.spent || 0}`, key: "spent" },
              { label: "Remaining", value: `$${(project.budget?.total || 0) - (project.budget?.spent || 0)}`, color: (project.budget?.total || 0) - (project.budget?.spent || 0) < 0 ? "var(--red)" : "var(--green)" },
            ].map(s => (
              <div key={s.label} style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8, padding: "14px 20px" }}>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 28, color: s.color || "var(--amber)" }}>{s.value}</div>
                <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)", marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)", marginBottom: 6 }}>TOTAL BUDGET</div>
              <input
                type="number" value={project.budget?.total || ""}
                onChange={e => onSave({ ...project, budget: { ...project.budget, total: parseFloat(e.target.value) || 0 } })}
                placeholder="0"
                style={{ width: "100%", background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)", padding: "10px 14px", fontSize: 14, outline: "none" }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)", marginBottom: 6 }}>SPENT SO FAR</div>
              <input
                type="number" value={project.budget?.spent || ""}
                onChange={e => onSave({ ...project, budget: { ...project.budget, spent: parseFloat(e.target.value) || 0 } })}
                placeholder="0"
                style={{ width: "100%", background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)", padding: "10px 14px", fontSize: 14, outline: "none" }}
              />
            </div>
          </div>
          {/* Materials cost breakdown */}
          {(project.materials || []).filter(m => m.cost > 0).length > 0 && (
            <div>
              <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)", marginBottom: 10 }}>MATERIALS COST BREAKDOWN</div>
              {(project.materials || []).filter(m => m.cost > 0).map((m, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: 13 }}>
                  <span style={{ color: m.have ? "var(--text3)" : "var(--text)" }}>{m.name}</span>
                  <span style={{ color: "var(--amber)", fontFamily: "var(--font-mono)" }}>${m.cost}</span>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", fontSize: 13 }}>
                <span style={{ color: "var(--text2)" }}>Materials total</span>
                <span style={{ color: "var(--amber)", fontFamily: "var(--font-mono)" }}>
                  ${(project.materials || []).reduce((sum, m) => sum + (m.cost || 0), 0).toFixed(2)}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "notes" && (
        <div>
          {editNotes ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <textarea
                value={notesVal}
                onChange={e => setNotesVal(e.target.value)}
                rows={10}
                style={{ background: "var(--bg2)", border: "1px solid var(--border2)", borderRadius: 8, color: "var(--text)", padding: "14px", fontSize: 14, outline: "none", resize: "vertical", lineHeight: 1.6 }}
              />
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => { onSave({ ...project, notes: notesVal }); setEditNotes(false); }} className="btn btn-amber">Save Notes</button>
                <button onClick={() => { setNotesVal(project.notes || ""); setEditNotes(false); }} className="btn btn-ghost">Cancel</button>
              </div>
            </div>
          ) : (
            <div onClick={() => setEditNotes(true)} style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8, padding: 16, cursor: "text", minHeight: 120 }}>
              {project.notes ? (
                <p style={{ fontSize: 14, color: "var(--text)", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{project.notes}</p>
              ) : (
                <p style={{ fontSize: 14, color: "var(--text3)", fontStyle: "italic" }}>Click to add notes…</p>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === "chat" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Sub-chat selector */}
          <div>
            <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)", marginBottom: 10 }}>CHAT CONTEXT</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {["overview", ...subChats].map(k => (
                <button key={k} onClick={() => { setChatKey(k); setMessages([]); }} className="btn" style={{
                  background: chatKey === k ? "var(--amber-dim)" : "transparent",
                  border: `1px solid ${chatKey === k ? "rgba(244,160,53,0.4)" : "var(--border)"}`,
                  color: chatKey === k ? "var(--amber)" : "var(--text3)",
                  fontSize: 12, padding: "6px 12px", textTransform: "capitalize",
                }}>{k === "overview" ? "🗂 Overview" : k}</button>
              ))}
            </div>
            {/* Add sub-chat */}
            <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
              {(SUB_CHAT_SUGGESTIONS[project.category] || []).filter(s => !subChats.includes(s)).map(s => (
                <button key={s} onClick={() => addSubChat(s)} className="btn" style={{
                  background: "transparent", border: "1px dashed var(--border2)",
                  color: "var(--text3)", fontSize: 11, padding: "4px 10px",
                }}>+ {s}</button>
              ))}
              <input
                value={customSubChat}
                onChange={e => setCustomSubChat(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addSubChat(customSubChat)}
                placeholder="Custom area…"
                style={{ background: "transparent", border: "1px dashed var(--border2)", borderRadius: 6, color: "var(--text)", padding: "4px 10px", fontSize: 11, outline: "none", width: 120 }}
              />
            </div>
          </div>

          {/* Chat messages */}
          <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 10, padding: 14, minHeight: 200, maxHeight: 400, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
            {messages.length === 0 && (
              <div style={{ color: "var(--text3)", fontSize: 13, textAlign: "center", marginTop: 40, fontFamily: "var(--font-mono)" }}>
                Ask Claude anything about {chatKey === "overview" ? "this project" : `the ${chatKey} side of this project`}
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                <div style={{
                  maxWidth: "85%", padding: "10px 14px", borderRadius: 10, fontSize: 14, lineHeight: 1.6,
                  background: m.role === "user" ? "var(--amber-dim)" : "var(--bg3)",
                  border: `1px solid ${m.role === "user" ? "rgba(244,160,53,0.2)" : "var(--border)"}`,
                  color: "var(--text)", whiteSpace: "pre-wrap",
                }}>{m.content}</div>
              </div>
            ))}
            {chatLoading && (
              <div style={{ display: "flex" }}>
                <div style={{ padding: "10px 14px", borderRadius: 10, background: "var(--bg3)", border: "1px solid var(--border)", color: "var(--text3)", fontSize: 13, fontFamily: "var(--font-mono)" }}>
                  thinking…
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat input */}
          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendMessage()}
              placeholder={`Ask about ${chatKey === "overview" ? "this project" : chatKey}…`}
              style={{ flex: 1, background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)", padding: "10px 14px", fontSize: 13, outline: "none" }}
            />
            <button onClick={sendMessage} disabled={chatLoading} className="btn btn-amber" style={{ opacity: chatLoading ? 0.6 : 1 }}>
              Send
            </button>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {showDeleteConfirm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 12, padding: 28, maxWidth: 360, width: "100%", textAlign: "center" }}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 22, marginBottom: 10 }}>Delete Project?</div>
            <div style={{ color: "var(--text2)", fontSize: 14, marginBottom: 24 }}>This can't be undone. All steps, materials, notes and chat history will be gone.</div>
            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <button onClick={() => onDelete(project.id)} className="btn" style={{ background: "rgba(201,107,90,0.15)", border: "1px solid rgba(201,107,90,0.4)", color: "var(--red)" }}>Yes, Delete</button>
              <button onClick={() => setShowDeleteConfirm(false)} className="btn btn-ghost">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
