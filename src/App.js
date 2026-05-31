import { useState, useEffect } from "react";
import { CATEGORIES, INITIAL_PROJECTS } from "./data/projects";
import { subscribeToProjects, saveProject, deleteProject, subscribeToIdeas, saveIdea, deleteIdea, exportAllData } from "./firebase/db";
import ProjectList from "./components/ProjectList";
import ProjectDetail from "./components/ProjectDetail";
import Discover from "./components/Discover";
import SavedIdeas from "./components/SavedIdeas";
import NewProjectModal from "./components/NewProjectModal";

const NAV = [
  { id: "projects", label: "Projects", icon: "📋" },
  { id: "discover", label: "Discover", icon: "✨" },
  { id: "saved", label: "Saved", icon: "🔖" },
];

export default function App() {
  const [tab, setTab] = useState("projects");
  const [projects, setProjects] = useState({});
  const [ideas, setIdeas] = useState({});
  const [openProjectId, setOpenProjectId] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [seeded, setSeeded] = useState(false);
  const [dbError, setDbError] = useState(false);

  // Subscribe to Firebase
  useEffect(() => {
    let unsubProjects, unsubIdeas;
    try {
      unsubProjects = subscribeToProjects((data) => {
        setProjects(data);
        // Seed initial projects if empty
        if (!seeded && Object.keys(data).length === 0) {
          setSeeded(true);
          INITIAL_PROJECTS.forEach(p => saveProject(p).catch(() => {}));
        }
      });
      unsubIdeas = subscribeToIdeas(setIdeas);
    } catch (e) {
      setDbError(true);
      // Fallback to local state with initial projects
      const local = {};
      INITIAL_PROJECTS.forEach(p => { local[p.id] = p; });
      setProjects(local);
    }
    return () => {
      if (unsubProjects) unsubProjects();
      if (unsubIdeas) unsubIdeas();
    };
  }, []);

  const handleSaveProject = async (project) => {
    const updated = { ...project, updatedAt: new Date().toISOString().split("T")[0] };
    setProjects(p => ({ ...p, [updated.id]: updated }));
    try { await saveProject(updated); } catch (e) {}
  };

  const handleDeleteProject = async (id) => {
    setProjects(p => { const n = { ...p }; delete n[id]; return n; });
    setOpenProjectId(null);
    try { await deleteProject(id); } catch (e) {}
  };

  const handleSaveIdea = async (idea) => {
    const withId = { ...idea, id: `idea_${Date.now()}`, savedAt: new Date().toISOString().split("T")[0] };
    setIdeas(i => ({ ...i, [withId.id]: withId }));
    try { await saveIdea(withId); } catch (e) {}
  };

  const handleDeleteIdea = async (id) => {
    setIdeas(i => { const n = { ...i }; delete n[id]; return n; });
    try { await deleteIdea(id); } catch (e) {}
  };

  const handleIdeaToProject = (idea) => {
    const catMatch = CATEGORIES.find(c => c.label.toLowerCase() === (idea.category || "").toLowerCase());
    const newProj = {
      id: `proj_${Date.now()}`,
      title: idea.title,
      category: catMatch?.id || "misc",
      status: "Not Started",
      difficulty: idea.difficulty || "Beginner",
      priority: "Medium",
      budget: { total: 0, spent: 0 },
      notes: "",
      materials: (idea.materials || []).map(m => ({ name: m, link: "", cost: 0, have: false })),
      steps: [
        { text: "Plan the project", done: false },
        { text: "Gather materials", done: false },
        { text: "Begin build", done: false },
      ],
      subChats: [],
      createdAt: new Date().toISOString().split("T")[0],
      updatedAt: new Date().toISOString().split("T")[0],
    };
    handleSaveProject(newProj);
    if (idea.id) handleDeleteIdea(idea.id);
    setTab("projects");
  };

  const handleExport = async () => {
    try {
      const data = await exportAllData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "makerhub-export.json"; a.click();
    } catch (e) {
      // fallback: export local state
      const data = { projects, ideas, exportedAt: new Date().toISOString() };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "makerhub-export.json"; a.click();
    }
  };

  const openProject = openProjectId ? projects[openProjectId] : null;
  const projectList = Object.values(projects).sort((a, b) => {
    const pri = { High: 0, Medium: 1, Low: 2 };
    return (pri[a.priority] ?? 1) - (pri[b.priority] ?? 1);
  });

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--text)", fontFamily: "var(--font-body)" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=IBM+Plex+Mono:wght@400;500&family=Lora:wght@400;600&display=swap');
        :root {
          --bg: #1C1A17;
          --bg2: #232018;
          --bg3: #2A2720;
          --border: rgba(255,255,255,0.08);
          --border2: rgba(255,255,255,0.14);
          --text: #EDE8DF;
          --text2: #A09880;
          --text3: #6B6455;
          --amber: #F4A035;
          --amber2: #E8892A;
          --amber-dim: rgba(244,160,53,0.12);
          --green: #6BAF7A;
          --red: #C96B5A;
          --blue: #5B8FBF;
          --font-display: 'Bebas Neue', sans-serif;
          --font-body: 'Lora', serif;
          --font-mono: 'IBM Plex Mono', monospace;
          --radius: 10px;
          --shadow: 0 2px 16px rgba(0,0,0,0.4);
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input, textarea, button, select { font-family: var(--font-body); }
        input::placeholder, textarea::placeholder { color: var(--text3); }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: var(--border2); border-radius: 99px; }
        .card { background: var(--bg2); border: 1px solid var(--border); border-radius: var(--radius); transition: border-color 0.2s, background 0.2s; }
        .card:hover { border-color: var(--border2); background: var(--bg3); }
        .btn { border: none; cursor: pointer; border-radius: 8px; padding: 8px 16px; font-size: 13px; transition: all 0.15s; }
        .btn-amber { background: var(--amber-dim); border: 1px solid rgba(244,160,53,0.3); color: var(--amber); }
        .btn-amber:hover { background: rgba(244,160,53,0.2); }
        .btn-ghost { background: rgba(255,255,255,0.04); border: 1px solid var(--border); color: var(--text2); }
        .btn-ghost:hover { background: rgba(255,255,255,0.08); color: var(--text); }
        .tag { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.05em; border-radius: 4px; padding: 2px 7px; }
        @media (max-width: 600px) {
          .hide-mobile { display: none !important; }
        }
        @media (min-width: 601px) {
          .hide-desktop { display: none !important; }
        }
      `}</style>

      {/* Header */}
      <header style={{
        borderBottom: `1px solid var(--border)`,
        padding: "0 20px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        height: 56, position: "sticky", top: 0, background: "var(--bg)", zIndex: 50,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 26, color: "var(--amber)", letterSpacing: 1 }}>
            MAKERHUB
          </span>
          <div className="hide-mobile" style={{ display: "flex", gap: 2 }}>
            {NAV.map(n => (
              <button key={n.id} onClick={() => { setTab(n.id); setOpenProjectId(null); }} className="btn" style={{
                background: tab === n.id ? "var(--amber-dim)" : "transparent",
                color: tab === n.id ? "var(--amber)" : "var(--text3)",
                border: tab === n.id ? "1px solid rgba(244,160,53,0.2)" : "1px solid transparent",
                fontSize: 13, padding: "6px 14px",
              }}>{n.icon} {n.label}</button>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {dbError && <span style={{ fontSize: 11, color: "var(--red)", fontFamily: "var(--font-mono)" }}>⚠ offline mode</span>}
          <button onClick={handleExport} className="btn btn-ghost" style={{ fontSize: 12 }}>⬇ Export</button>
          <button onClick={() => setShowNew(true)} className="btn btn-amber">+ New</button>
        </div>
      </header>

      {/* Main */}
      <main style={{ maxWidth: 900, margin: "0 auto", padding: "20px 16px", paddingBottom: 80 }}>
        {openProject ? (
          <ProjectDetail
            project={openProject}
            onBack={() => setOpenProjectId(null)}
            onSave={handleSaveProject}
            onDelete={handleDeleteProject}
          />
        ) : tab === "projects" ? (
          <ProjectList
            projects={projectList}
            onOpen={(id) => setOpenProjectId(id)}
            onNew={() => setShowNew(true)}
          />
        ) : tab === "discover" ? (
          <Discover onSaveIdea={handleSaveIdea} onAddProject={handleIdeaToProject} />
        ) : (
          <SavedIdeas ideas={Object.values(ideas)} onDelete={handleDeleteIdea} onToProject={handleIdeaToProject} />
        )}
      </main>

      {/* Mobile nav */}
      <nav className="hide-desktop" style={{
        position: "fixed", bottom: 0, left: 0, right: 0,
        background: "var(--bg2)", borderTop: "1px solid var(--border)",
        display: "flex", zIndex: 50,
      }}>
        {NAV.map(n => (
          <button key={n.id} onClick={() => { setTab(n.id); setOpenProjectId(null); }} style={{
            flex: 1, background: "none", border: "none", cursor: "pointer",
            padding: "10px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
            color: tab === n.id ? "var(--amber)" : "var(--text3)",
            borderTop: tab === n.id ? "2px solid var(--amber)" : "2px solid transparent",
          }}>
            <span style={{ fontSize: 18 }}>{n.icon}</span>
            <span style={{ fontSize: 10, fontFamily: "var(--font-mono)" }}>{n.label}</span>
          </button>
        ))}
      </nav>

      {showNew && (
        <NewProjectModal onClose={() => setShowNew(false)} onSave={(p) => { handleSaveProject(p); setOpenProjectId(p.id); }} />
      )}
    </div>
  );
}
