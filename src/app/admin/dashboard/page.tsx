"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

type Project = {
  id: number;
  title: string;
  description: string;
  tech: string;
  link: string;
};

type ThemeName = "botanical" | "midnight" | "purple";
type AppearanceMode = "light" | "dark";

type PortfolioState = {
  projects: Project[];
  skills: string[];
  photo: string;
  theme: ThemeName;
  mode: AppearanceMode;
};

type AnalyticsData = {
  stats: {
    totalUsers: number;
    activeSessions: number;
    totalFavourites: number;
    totalProjects: number;
  };
  recentUsers: {
    id: string;
    name: string;
    email: string;
    createdAt: string;
  }[];
  popularProjects: {
    projectId: number;
    title: string;
    favourites: number;
  }[];
};

const defaultProjects: Project[] = [
  {
    id: 1,
    title: "The Gardeners",
    description: "A community concept for plant lovers and gardening enthusiasts.",
    tech: "Next.js, Tailwind CSS",
    link: "",
  },
  {
    id: 2,
    title: "PlantWise",
    description: "A plant-learning concept that makes botanical knowledge more accessible.",
    tech: "Next.js, TypeScript",
    link: "",
  },
  {
    id: 3,
    title: "Personal Portfolio",
    description: "My journey in botany, technology, AI, and creative development.",
    tech: "Next.js, TypeScript, Tailwind CSS",
    link: "",
  },
];

const defaultSkills = [
  "Botany",
  "Plant Science",
  "HTML",
  "Next.js",
  "TypeScript",
  "Tailwind CSS",
  "AI Learning",
  "MS Excel",
  "Canva",
  "Communication",
  "Organic Gardening",
];

const themeOptions: Record<
  ThemeName,
  {
    label: string;
    bg: string;
    card: string;
    text: string;
    muted: string;
    accent: string;
    border: string;
  }
> = {
  botanical: {
    label: "Botanical",
    bg: "#f4f5ed",
    card: "#ffffff",
    text: "#24392d",
    muted: "#718075",
    accent: "#477252",
    border: "#dce5d9",
  },
  midnight: {
    label: "Midnight",
    bg: "#edf1f8",
    card: "#ffffff",
    text: "#17243a",
    muted: "#687994",
    accent: "#477fbd",
    border: "#d6deeb",
  },
  purple: {
    label: "Purple Bloom",
    bg: "#f5f0fa",
    card: "#ffffff",
    text: "#352344",
    muted: "#887397",
    accent: "#8957b5",
    border: "#e4d8ef",
  },
};

const STORAGE_KEY = "hajira-portfolio-editor-v1";

function getPalette(theme: ThemeName, mode: AppearanceMode) {
  const base = themeOptions[theme];

  if (mode === "light") return base;

  const darkAccents: Record<ThemeName, string> = {
    botanical: "#8bc49a",
    midnight: "#69caff",
    purple: "#c49be8",
  };

  return {
    ...base,
    bg: "#101827",
    card: "#1a2639",
    text: "#edf4ff",
    muted: "#9eafc7",
    accent: darkAccents[theme],
    border: "#2d3c53",
  };
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function AdminDashboardPage() {
  const router = useRouter();

  const [projects, setProjects] = useState<Project[]>(defaultProjects);
  const [skills, setSkills] = useState<string[]>(defaultSkills);
  const [photo, setPhoto] = useState("");
  const [theme, setTheme] = useState<ThemeName>("botanical");
  const [mode, setMode] = useState<AppearanceMode>("light");

  const [editing] = useState(true);
  const [ready, setReady] = useState(false);
  const [skillInput, setSkillInput] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [projectForm, setProjectForm] = useState({
    title: "",
    description: "",
    tech: "",
    link: "",
  });

  const [menuOpen, setMenuOpen] = useState(false);

  const [adminTab, setAdminTab] = useState<
    "overview" | "profile" | "projects" | "skills" | "appearance" | "account"
  >("overview");

  const [currentUsername, setCurrentUsername] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountLoading, setAccountLoading] = useState(false);
  const [accountMessage, setAccountMessage] = useState("");
  const [accountError, setAccountError] = useState("");

  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");

  const loadAnalytics = async () => {
    setAnalyticsLoading(true);
    setAnalyticsError("");

    try {
      const response = await fetch("/api/admin/analytics", {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load analytics.");
      }

      setAnalytics(data as AnalyticsData);
    } catch (error) {
      console.error("Analytics loading error:", error);
      setAnalyticsError(
        error instanceof Error
          ? error.message
          : "Could not load analytics. Please try again."
      );
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    const loadPortfolio = async () => {
      try {
        const sessionResult = await authClient.getSession();
        const session = sessionResult.data;

        const userRole = session
          ? (session.user as typeof session.user & { role?: string }).role
          : undefined;

        if (!session || userRole !== "admin") {
          router.replace("/admin");
          return;
        }

        const accountResponse = await fetch("/api/admin/account", {
          cache: "no-store",
        });

        if (accountResponse.ok) {
          const accountData = await accountResponse.json();
          setCurrentUsername(accountData.username || "");
        }

        const response = await fetch("/api/portfolio", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Could not load portfolio from Neon");
        }

        const data = await response.json();
        let content = data.content as Partial<PortfolioState> | null;

        if (!content || Object.keys(content).length === 0) {
          const local = localStorage.getItem(STORAGE_KEY);

          content = local
            ? (JSON.parse(local) as Partial<PortfolioState>)
            : {
                projects: defaultProjects,
                skills: defaultSkills,
                photo: "",
                theme: "botanical",
                mode: "light",
              };

          const saveResponse = await fetch("/api/portfolio", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(content),
          });

          if (!saveResponse.ok) {
            throw new Error("Could not migrate existing portfolio data to Neon");
          }
        }

        if (Array.isArray(content.projects)) {
          setProjects(content.projects);
        }

        if (Array.isArray(content.skills)) {
          setSkills(content.skills);
        }

        if (typeof content.photo === "string") {
          setPhoto(content.photo);
        }

        if (content.theme && content.theme in themeOptions) {
          setTheme(content.theme);
        } else {
          setTheme("botanical");
        }

        if (content.mode === "light" || content.mode === "dark") {
          setMode(content.mode);
        } else {
          setMode("light");
        }

        setReady(true);
        void loadAnalytics();
      } catch (error) {
        console.error("Portfolio loading error:", error);
        alert(
          "Could not load your portfolio from Neon. Please check your database connection and refresh."
        );
      }
    };

    loadPortfolio();
    // loadAnalytics is intentionally called after admin-session verification.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  useEffect(() => {
    if (!ready) return;

    const timer = window.setTimeout(async () => {
      try {
        const content: PortfolioState = {
          projects,
          skills,
          photo,
          theme,
          mode,
        };

        const response = await fetch("/api/portfolio", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(content),
        });

        if (!response.ok) throw new Error("Portfolio save failed");

        localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
        console.log("Portfolio saved to Neon");
      } catch (error) {
        console.error("Portfolio save error:", error);
      }
    }, 700);

    return () => window.clearTimeout(timer);
  }, [ready, projects, skills, photo, theme, mode]);

  const handleLogout = async () => {
    try {
      await authClient.signOut();
    } finally {
      router.replace("/admin");
      router.refresh();
    }
  };

  const handleAccountUpdate = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setAccountError("");
    setAccountMessage("");

    if (!newUsername.trim() && !newPassword) {
      setAccountError("Enter a new username or a new password.");
      return;
    }

    if (newPassword && newPassword.length < 12) {
      setAccountError("New password must be at least 12 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setAccountError("New passwords do not match.");
      return;
    }

    setAccountLoading(true);

    try {
      const response = await fetch("/api/admin/account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newUsername: newUsername.trim(),
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setAccountError(data.message || "Could not update account.");
        return;
      }

      setAccountMessage("Account updated. Redirecting to login...");
      alert(data.message || "Account updated. Please log in again.");
      router.replace("/admin");
    } catch {
      setAccountError("Something went wrong. Please try again.");
    } finally {
      setAccountLoading(false);
    }
  };

  const currentTheme = getPalette(theme, mode);

  const clearProjectForm = () => {
    setProjectForm({
      title: "",
      description: "",
      tech: "",
      link: "",
    });
    setEditingId(null);
  };

  const handlePhotoUpload = (file?: File) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const image = new Image();

      image.onload = () => {
        const canvas = document.createElement("canvas");
        const maxSize = 800;
        const scale = Math.min(
          1,
          maxSize / Math.max(image.width, image.height)
        );

        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));

        const context = canvas.getContext("2d");
        if (!context) return;

        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        setPhoto(canvas.toDataURL("image/jpeg", 0.72));
      };

      image.onerror = () =>
        alert("Could not read that image. Please try another photo.");

      image.src = String(reader.result);
    };

    reader.onerror = () => alert("Photo upload failed. Please try again.");
    reader.readAsDataURL(file);
  };

  const submitProject = () => {
    if (!projectForm.title.trim()) {
      alert("Please add a project title first.");
      return;
    }

    if (editingId !== null) {
      setProjects((items) =>
        items.map((item) =>
          item.id === editingId ? { ...item, ...projectForm } : item
        )
      );
    } else {
      setProjects((items) => [
        ...items,
        { id: Date.now(), ...projectForm },
      ]);
    }

    clearProjectForm();
  };

  const editProject = (project: Project) => {
    setEditingId(project.id);
    setProjectForm({
      title: project.title,
      description: project.description,
      tech: project.tech,
      link: project.link,
    });
  };

  const removeProject = (id: number) => {
    if (!window.confirm("Remove this project from your portfolio?")) return;

    setProjects((items) => items.filter((item) => item.id !== id));

    if (editingId === id) clearProjectForm();
  };

  const addSkill = () => {
    const cleanSkill = skillInput.trim();
    if (!cleanSkill) return;

    if (
      skills.some(
        (item) => item.toLowerCase() === cleanSkill.toLowerCase()
      )
    ) {
      setSkillInput("");
      return;
    }

    setSkills((items) => [...items, cleanSkill]);
    setSkillInput("");
  };

  const resetAll = () => {
    if (
      !window.confirm(
        "Reset your projects, skills, photo, theme and mode to the original defaults?"
      )
    ) {
      return;
    }

    setProjects(defaultProjects);
    setSkills(defaultSkills);
    setPhoto("");
    setTheme("botanical");
    setMode("light");
    clearProjectForm();
  };

  return (
    <main
      className="portfolio"
      style={{ background: currentTheme.bg, color: currentTheme.text }}
    >
      <style>{`
        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        body { margin: 0; }
        .portfolio { min-height:100vh; font-family:Arial,Helvetica,sans-serif; transition:background .25s,color .25s; }
        .wrap { width:min(1080px,92%); margin:0 auto; }
        .nav { display:flex; justify-content:space-between; align-items:center; gap:16px; padding:24px 0; }
        .navlinks { display:flex; gap:24px; align-items:center; }
        .navlinks a,.mobilelinks a { color:inherit; text-decoration:none; opacity:.8; }
        .navlinks a:hover,.mobilelinks a:hover { opacity:1; color:${currentTheme.accent}; }
        .mobilelinks { display:flex; flex-direction:column; gap:14px; padding:10px 0 20px; }
        .button { display:inline-flex; align-items:center; justify-content:center; gap:8px; border:1px solid ${currentTheme.border}; background:${currentTheme.card}; color:${currentTheme.text}; border-radius:30px; padding:11px 17px; text-decoration:none; cursor:pointer; transition:.2s; }
        .button:hover { transform:translateY(-2px); }
        .button:disabled { opacity:.6; cursor:not-allowed; transform:none; }
        .primary { background:${currentTheme.accent}; border-color:${currentTheme.accent}; color:white; }
        .section { padding:78px 0; }
        .tag { display:inline-block; border:1px solid ${currentTheme.border}; border-radius:30px; padding:7px 12px; color:${currentTheme.accent}; background:${currentTheme.card}; font-size:12px; }
        .hero { display:grid; grid-template-columns:1.15fr .85fr; align-items:center; gap:35px; padding:55px 0 80px; }
        .hero h1 { font-size:clamp(42px,7vw,76px); letter-spacing:-4px; line-height:1.06; margin:18px 0; }
        .muted { color:${currentTheme.muted}; line-height:1.8; }
        .heading { font-size:clamp(32px,5vw,48px); letter-spacing:-2px; margin:15px 0; }
        .profile { width:290px; height:290px; max-width:100%; object-fit:cover; border-radius:50%; border:8px solid ${currentTheme.card}; box-shadow:0 15px 45px #0001; }
        .grid3 { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:18px; margin-top:28px; }
        .card { border:1px solid ${currentTheme.border}; background:${currentTheme.card}; border-radius:20px; padding:23px; }
        .skill { border:1px solid ${currentTheme.border}; background:${currentTheme.card}; border-radius:14px; padding:14px 16px; }
        .project { display:flex; flex-direction:column; gap:14px; min-height:245px; }
        .project h3 { margin:0; font-size:21px; }
        .project p { margin:0; line-height:1.7; color:${currentTheme.muted}; }
        .tech { color:${currentTheme.accent}; font-size:13px; font-weight:bold; }
        .tiny { border:1px solid ${currentTheme.border}; background:${currentTheme.bg}; color:${currentTheme.text}; border-radius:9px; padding:7px 10px; cursor:pointer; }
        .contactgrid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:15px; margin-top:25px; }
        .footer { border-top:1px solid ${currentTheme.border}; padding:26px 0; color:${currentTheme.muted}; font-size:13px; }
        .mobilemenu { display:none; }
        .admin-shell { display:grid; grid-template-columns:220px minmax(0,1fr); gap:22px; margin:28px 0; padding:22px; border:1px solid ${currentTheme.border}; border-radius:26px; background:${currentTheme.card}; box-shadow:0 18px 55px #14251a12; }
        .admin-side { display:flex; flex-direction:column; gap:8px; padding:8px; border-right:1px solid ${currentTheme.border}; }
        .admin-brand { padding:12px 12px 22px; font-weight:800; font-size:18px; }
        .admin-nav { display:flex; align-items:center; gap:11px; width:100%; padding:12px 14px; border:0; border-radius:12px; text-align:left; background:transparent; color:${currentTheme.muted}; cursor:pointer; font-size:14px; }
        .admin-nav.active { background:${currentTheme.bg}; color:${currentTheme.accent}; font-weight:700; }
        .admin-main { min-width:0; padding:8px 8px 8px 4px; }
        .admin-top { display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:22px; }
        .admin-stats { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; margin:20px 0; }
        .admin-stat { border:1px solid ${currentTheme.border}; background:${currentTheme.bg}; border-radius:16px; padding:18px; min-width:0; }
        .admin-stat strong { display:block; font-size:28px; margin-top:8px; overflow-wrap:anywhere; }
        .admin-panel { border:1px solid ${currentTheme.border}; background:${currentTheme.bg}; border-radius:18px; padding:20px; margin-top:16px; }
        .admin-panel input,.admin-panel textarea { width:100%; padding:12px; margin:7px 0 13px; border:1px solid ${currentTheme.border}; border-radius:10px; background:${currentTheme.card}; color:${currentTheme.text}; }
        .admin-panel textarea { min-height:100px; resize:vertical; }
        .admin-row { display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; border:1px solid ${currentTheme.border}; background:${currentTheme.card}; border-radius:13px; padding:13px; margin:9px 0; }
        .theme-card { display:flex; align-items:center; gap:12px; min-width:180px; flex:1; padding:14px; border:1px solid ${currentTheme.border}; border-radius:14px; background:${currentTheme.card}; color:${currentTheme.text}; cursor:pointer; text-align:left; }
        .theme-swatch { width:34px; height:34px; flex:none; border-radius:50%; border:3px solid ${currentTheme.border}; }
        .mode-choice { flex:1; min-width:180px; padding:16px; border:1px solid ${currentTheme.border}; border-radius:14px; background:${currentTheme.card}; color:${currentTheme.text}; cursor:pointer; text-align:left; }
        .mode-choice.active { outline:2px solid ${currentTheme.accent}; }
        .skillchip { display:inline-flex; align-items:center; gap:8px; padding:7px 9px 7px 13px; border:1px solid ${currentTheme.border}; border-radius:30px; background:${currentTheme.card}; }
        .analytics-table { width:100%; border-collapse:collapse; font-size:13px; }
        .analytics-table th,.analytics-table td { padding:12px 9px; text-align:left; border-bottom:1px solid ${currentTheme.border}; vertical-align:top; }
        .analytics-table th { color:${currentTheme.muted}; font-weight:700; }
        .analytics-table td { overflow-wrap:anywhere; }
        .analytics-scroll { overflow-x:auto; }
        @media(max-width:740px) {
          .admin-shell {grid-template-columns:1fr;padding:12px;}
          .admin-side {border-right:0;border-bottom:1px solid ${currentTheme.border};padding:4px 0 14px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));}
          .admin-brand {grid-column:1/-1;padding:8px;}
          .admin-main {padding:8px 2px;}
          .admin-stats {grid-template-columns:repeat(2,minmax(0,1fr));}
        }
        @media(max-width:480px) {
          .admin-stats {grid-template-columns:1fr;}
          .analytics-table {min-width:520px;}
        }
        @media(max-width:740px) {
          .navlinks {display:none;}
          .mobilemenu{display:block;}
          .hero{grid-template-columns:1fr;text-align:center;padding-top:40px;}
          .hero h1{letter-spacing:-2px;}
          .heroactions{justify-content:center;}
          .grid3,.contactgrid{grid-template-columns:1fr;}
          .section{padding:55px 0;}
          .profile{width:235px;height:235px;}
          .heading{letter-spacing:-1px;}
        }
      `}</style>

      <div className="wrap">
        <nav className="nav">
          <a
            href="#top"
            style={{
              color: currentTheme.accent,
              fontWeight: 800,
              textDecoration: "none",
              fontSize: 22,
            }}
          >
            HS.
          </a>

          <div className="navlinks">
            <a href="#about">About</a>
            <a href="#skills">Skills</a>
            <a href="#projects">Projects</a>
            <a href="#contact">Contact</a>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button className="button" onClick={handleLogout}>
              Log out
            </button>
            <button
              className="tiny mobilemenu"
              onClick={() => setMenuOpen((value) => !value)}
              aria-label="Toggle navigation"
            >
              ☰
            </button>
          </div>
        </nav>

        {menuOpen && (
          <div className="mobilelinks">
            <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
            <a href="#skills" onClick={() => setMenuOpen(false)}>Skills</a>
            <a href="#projects" onClick={() => setMenuOpen(false)}>Projects</a>
            <a href="#contact" onClick={() => setMenuOpen(false)}>Contact</a>
          </div>
        )}

        {editing && (
          <section className="admin-shell" aria-label="Portfolio admin panel">
            <aside className="admin-side">
              <div className="admin-brand">✦ Portfolio Admin</div>

              <button className={`admin-nav ${adminTab === "overview" ? "active" : ""}`} onClick={() => setAdminTab("overview")}>▦ <span>Overview</span></button>
              <button className={`admin-nav ${adminTab === "profile" ? "active" : ""}`} onClick={() => setAdminTab("profile")}>◎ <span>Profile</span></button>
              <button className={`admin-nav ${adminTab === "projects" ? "active" : ""}`} onClick={() => setAdminTab("projects")}>▤ <span>Projects</span></button>
              <button className={`admin-nav ${adminTab === "skills" ? "active" : ""}`} onClick={() => setAdminTab("skills")}>✧ <span>Skills</span></button>
              <button className={`admin-nav ${adminTab === "appearance" ? "active" : ""}`} onClick={() => setAdminTab("appearance")}>◐ <span>Appearance</span></button>
              <button className={`admin-nav ${adminTab === "account" ? "active" : ""}`} onClick={() => setAdminTab("account")}>⚙ <span>Account Settings</span></button>
            </aside>

            <div className="admin-main">
              <div className="admin-top">
                <div>
                  <p className="muted" style={{ margin: "0 0 5px", fontSize: 12, letterSpacing: 1, textTransform: "uppercase" }}>
                    Workspace / Portfolio
                  </p>
                  <h2 style={{ margin: 0, fontSize: 26 }}>
                    {({
                      overview: "Dashboard overview",
                      profile: "Profile settings",
                      projects: "Manage projects",
                      skills: "Manage skills",
                      appearance: "Appearance & themes",
                      account: "Account Settings",
                    } as const)[adminTab]}
                  </h2>
                </div>
                <button className="button primary" onClick={handleLogout}>Log out</button>
              </div>

              {adminTab === "overview" && (
                <>
                  <p className="muted" style={{ marginTop: 0 }}>
                    Welcome back. Monitor your community activity and manage your portfolio from one place.
                  </p>

                  <div className="admin-top" style={{ marginBottom: 8 }}>
                    <span className="muted" style={{ fontSize: 13 }}>
                      {analyticsLoading ? "Updating community analytics..." : "Community analytics"}
                    </span>
                    <button className="button" onClick={() => void loadAnalytics()} disabled={analyticsLoading}>
                      {analyticsLoading ? "Refreshing..." : "↻ Refresh analytics"}
                    </button>
                  </div>

                  {analyticsError && (
                    <div className="admin-panel" role="alert">
                      <p style={{ color: "#dc2626", marginTop: 0 }}>{analyticsError}</p>
                      <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>
                        Check that the analytics API route and database table names are correct, then refresh.
                      </p>
                    </div>
                  )}

                  <div className="admin-stats">
                    <div className="admin-stat">
                      <span className="muted">Registered users</span>
                      <strong>{analytics ? analytics.stats.totalUsers : "—"}</strong>
                    </div>
                    <div className="admin-stat">
                      <span className="muted">Active sessions</span>
                      <strong>{analytics ? analytics.stats.activeSessions : "—"}</strong>
                    </div>
                    <div className="admin-stat">
                      <span className="muted">Project favourites</span>
                      <strong>{analytics ? analytics.stats.totalFavourites : "—"}</strong>
                    </div>
                    <div className="admin-stat">
                      <span className="muted">Portfolio projects</span>
                      <strong>{projects.length}</strong>
                    </div>
                    <div className="admin-stat">
                      <span className="muted">Skills & interests</span>
                      <strong>{skills.length}</strong>
                    </div>
                    <div className="admin-stat">
                      <span className="muted">Active theme</span>
                      <strong style={{ fontSize: 20 }}>{themeOptions[theme].label}</strong>
                    </div>
                  </div>

                  <div className="admin-panel">
                    <h3 style={{ marginTop: 0 }}>Popular projects</h3>
                    {!analytics && (
                      <p className="muted">
                        {analyticsLoading ? "Loading favourite activity..." : "Project popularity will appear here when analytics load."}
                      </p>
                    )}
                    {analytics && analytics.popularProjects.length === 0 && (
                      <p className="muted">No project favourites have been recorded yet.</p>
                    )}
                    {analytics?.popularProjects.map((project) => (
                      <div className="admin-row" key={project.projectId}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <strong>{project.title}</strong>
                          <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
                            Project ID: {project.projectId}
                          </p>
                        </div>
                        <strong style={{ color: currentTheme.accent, whiteSpace: "nowrap" }}>
                          {project.favourites} ♥
                        </strong>
                      </div>
                    ))}
                  </div>

                  <div className="admin-panel">
                    <h3 style={{ marginTop: 0 }}>Recent signups</h3>
                    {!analytics && (
                      <p className="muted">
                        {analyticsLoading ? "Loading registered users..." : "Recent users will appear here when analytics load."}
                      </p>
                    )}
                    {analytics && analytics.recentUsers.length === 0 && (
                      <p className="muted">No registered users found yet.</p>
                    )}
                    {analytics && analytics.recentUsers.length > 0 && (
                      <div className="analytics-scroll">
                        <table className="analytics-table">
                          <thead>
                            <tr>
                              <th>Name</th>
                              <th>Email</th>
                              <th>Joined</th>
                            </tr>
                          </thead>
                          <tbody>
                            {analytics.recentUsers.map((user) => (
                              <tr key={user.id}>
                                <td>{user.name || "Unnamed user"}</td>
                                <td>{user.email}</td>
                                <td>{formatDate(user.createdAt)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <p className="muted" style={{ fontSize: 12, marginBottom: 0 }}>
                      Showing the latest 8 registered accounts.
                    </p>
                  </div>

                  <div className="admin-panel">
                    <h3 style={{ marginTop: 0 }}>Quick actions</h3>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <button className="button primary" onClick={() => { setAdminTab("projects"); clearProjectForm(); }}>＋ Add a project</button>
                      <button className="button" onClick={() => setAdminTab("skills")}>＋ Manage skills</button>
                      <button className="button" onClick={() => setAdminTab("appearance")}>Change appearance</button>
                    </div>
                  </div>

                  <p className="muted" style={{ fontSize: 13 }}>
                    Active sessions counts non-expired login sessions stored in the database. It does not necessarily mean those users are online right now. Login history is not available from this count.
                  </p>
                  <p className="muted" style={{ fontSize: 13 }}>
                    Portfolio changes are saved automatically to your connected database.
                  </p>
                </>
              )}

              {adminTab === "profile" && (
                <div className="admin-panel">
                  <h3 style={{ marginTop: 0 }}>Profile picture</h3>

                  <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
                    {photo ? (
                      <img src={photo} alt="Current profile" style={{ width: 116, height: 116, borderRadius: "50%", objectFit: "cover", border: `4px solid ${currentTheme.card}` }} />
                    ) : (
                      <img src="/profile.png" alt="Profile preview" onError={(event) => { event.currentTarget.style.display = "none"; }} style={{ width: 116, height: 116, borderRadius: "50%", objectFit: "cover", border: `4px solid ${currentTheme.card}` }} />
                    )}

                    <div style={{ flex: 1, minWidth: 220 }}>
                      <label htmlFor="portfolio-photo-upload" style={{ display: "block", fontWeight: 700 }}>
                        Upload a new photo
                      </label>
                      <input
                        id="portfolio-photo-upload"
                        type="file"
                        accept="image/*"
                        onChange={(event) => {
                          handlePhotoUpload(event.target.files?.[0]);
                          event.currentTarget.value = "";
                        }}
                      />
                      <p className="muted" style={{ margin: "0 0 10px", fontSize: 13 }}>
                        Choose an image from your device. The preview updates on your portfolio.
                      </p>
                      <button className="tiny" type="button" onClick={() => setPhoto("")}>
                        Use default photo
                      </button>
                    </div>
                  </div>

                  <div style={{ marginTop: 24 }}>
                    <strong>Portfolio identity</strong>
                    <p className="muted" style={{ marginBottom: 0 }}>
                      Hajira SaadUllah · BS Botany · University of Sargodha
                    </p>
                    <p className="muted" style={{ marginTop: 5, fontSize: 13 }}>
                      Your public introduction and contact links remain unchanged in this version.
                    </p>
                  </div>
                </div>
              )}

              {adminTab === "projects" && (
                <>
                  <div className="admin-panel">
                    <h3 style={{ marginTop: 0 }}>
                      {editingId === null ? "Add a new project" : "Edit project"}
                    </h3>

                    <input
                      placeholder="Project name"
                      value={projectForm.title}
                      onChange={(event) => setProjectForm((form) => ({ ...form, title: event.target.value }))}
                    />
                    <textarea
                      placeholder="Project description"
                      value={projectForm.description}
                      onChange={(event) => setProjectForm((form) => ({ ...form, description: event.target.value }))}
                    />
                    <input
                      placeholder="Technologies used"
                      value={projectForm.tech}
                      onChange={(event) => setProjectForm((form) => ({ ...form, tech: event.target.value }))}
                    />
                    <input
                      placeholder="Project URL (optional)"
                      value={projectForm.link}
                      onChange={(event) => setProjectForm((form) => ({ ...form, link: event.target.value }))}
                    />

                    <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
                      <button className="button primary" onClick={submitProject}>
                        {editingId === null ? "＋ Add project" : "Save changes"}
                      </button>
                      <button className="button" onClick={clearProjectForm}>Clear form</button>
                    </div>
                  </div>

                  <div className="admin-panel">
                    <h3 style={{ marginTop: 0 }}>Your projects ({projects.length})</h3>
                    {projects.length === 0 && <p className="muted">No projects yet. Add your first project above.</p>}

                    {projects.map((project) => (
                      <div className="admin-row" key={project.id}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <strong>{project.title}</strong>
                          <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
                            {project.tech || "No technologies listed"}
                          </p>
                        </div>
                        <div style={{ display: "flex", gap: 7 }}>
                          <button className="tiny" type="button" onClick={() => { editProject(project); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
                          <button className="tiny" type="button" onClick={() => removeProject(project.id)}>Delete</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {adminTab === "skills" && (
                <div className="admin-panel">
                  <h3 style={{ marginTop: 0 }}>Skills & interests</h3>
                  <p className="muted" style={{ marginTop: 0 }}>
                    Show your growing toolkit across botany, technology and creativity.
                  </p>

                  <div style={{ display: "flex", gap: 9, flexWrap: "wrap", alignItems: "center" }}>
                    <input
                      style={{ flex: "1 1 220px", margin: 0 }}
                      placeholder="Type a skill and press Enter"
                      value={skillInput}
                      onChange={(event) => setSkillInput(event.target.value)}
                      onKeyDown={(event) => { if (event.key === "Enter") addSkill(); }}
                    />
                    <button className="button primary" onClick={addSkill}>＋ Add skill</button>
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 20 }}>
                    {skills.map((skill) => (
                      <span className="skillchip" key={skill}>
                        {skill}
                        <button className="tiny" onClick={() => setSkills((items) => items.filter((value) => value !== skill))} aria-label={`Remove ${skill}`}>×</button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {adminTab === "appearance" && (
                <div className="admin-panel">
                  <h3 style={{ marginTop: 0 }}>Color template</h3>
                  <p className="muted" style={{ marginTop: 0 }}>
                    Choose one of the three portfolio themes.
                  </p>

                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                    {(Object.keys(themeOptions) as ThemeName[]).map((name) => (
                      <button
                        className="theme-card"
                        key={name}
                        onClick={() => setTheme(name)}
                        style={{ outline: theme === name ? `2px solid ${themeOptions[name].accent}` : "none" }}
                      >
                        <span
                          className="theme-swatch"
                          style={{ background: `linear-gradient(135deg, ${themeOptions[name].bg} 50%, ${themeOptions[name].accent} 50%)` }}
                        />
                        <span style={{ flex: 1 }}>
                          <strong>{themeOptions[name].label}</strong>
                          <span className="muted" style={{ display: "block", fontSize: 12 }}>
                            {theme === name ? "Currently selected" : "Select palette"}
                          </span>
                        </span>
                        {theme === name && <span style={{ color: themeOptions[name].accent, fontWeight: 800 }}>✓</span>}
                      </button>
                    ))}
                  </div>

                  <div style={{ marginTop: 28 }}>
                    <h3>Display mode</h3>
                    <p className="muted" style={{ marginTop: 0 }}>
                      Choose whether your portfolio uses light or dark mode by default.
                    </p>

                    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                      <button
                        className={`mode-choice ${mode === "light" ? "active" : ""}`}
                        onClick={() => setMode("light")}
                      >
                        <strong>☀️ Light mode</strong>
                        <p className="muted" style={{ marginBottom: 0, fontSize: 13 }}>
                          Bright backgrounds and soft colors
                        </p>
                        {mode === "light" && <span style={{ color: currentTheme.accent }}>✓ Selected</span>}
                      </button>

                      <button
                        className={`mode-choice ${mode === "dark" ? "active" : ""}`}
                        onClick={() => setMode("dark")}
                      >
                        <strong>🌙 Dark mode</strong>
                        <p className="muted" style={{ marginBottom: 0, fontSize: 13 }}>
                          Dark backgrounds and comfortable contrast
                        </p>
                        {mode === "dark" && <span style={{ color: currentTheme.accent }}>✓ Selected</span>}
                      </button>
                    </div>
                  </div>

                  <div style={{ marginTop: 24, padding: 18, borderRadius: 16, background: currentTheme.card, border: `1px solid ${currentTheme.border}` }}>
                    <span className="tag">Live preview</span>
                    <h2 style={{ color: currentTheme.accent, marginBottom: 5 }}>
                      Botany × Technology × AI
                    </h2>
                    <p className="muted" style={{ marginTop: 0 }}>
                      {themeOptions[theme].label} · {mode === "light" ? "Light mode" : "Dark mode"}
                    </p>
                    <button className="button primary">Accent button</button>
                  </div>

                  <button className="tiny" style={{ marginTop: 20 }} onClick={resetAll}>
                    Reset portfolio content and appearance
                  </button>
                </div>
              )}

              {adminTab === "account" && (
                <div className="admin-panel">
                  <h3 style={{ marginTop: 0 }}>Account Settings</h3>
                  <p className="muted">
                    Current username: <strong>{currentUsername || "Loading..."}</strong>
                  </p>

                  <form onSubmit={handleAccountUpdate}>
                    <input
                      type="password"
                      placeholder="Current password"
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                      autoComplete="current-password"
                      required
                    />
                    <input
                      type="text"
                      placeholder="New username (leave blank to keep current)"
                      value={newUsername}
                      onChange={(event) => setNewUsername(event.target.value)}
                      minLength={3}
                      maxLength={40}
                      autoComplete="username"
                    />
                    <input
                      type="password"
                      placeholder="New password (at least 12 characters)"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      autoComplete="new-password"
                    />
                    <input
                      type="password"
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      autoComplete="new-password"
                    />

                    {accountError && <p style={{ color: "#dc2626" }}>{accountError}</p>}
                    {accountMessage && <p style={{ color: "green" }}>{accountMessage}</p>}

                    <button className="button primary" type="submit" disabled={accountLoading}>
                      {accountLoading ? "Saving..." : "Save account changes"}
                    </button>
                  </form>

                  <p className="muted" style={{ fontSize: 13 }}>
                    After saving, you will be signed out. Log in again with your updated credentials.
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        <section className="hero" id="top">
          <div>
            <span className="tag">🌱 Botany × Technology × AI</span>
            <h1>Hi, I’m <span style={{ color: currentTheme.accent }}>Hajira</span> SaadUllah.</h1>
            <p className="muted" style={{ fontSize: 17, maxWidth: 550 }}>
              BS Botany student exploring the intersection of plant science, technology, artificial intelligence, and sustainable agriculture.
            </p>
            <div className="heroactions" style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
              <a className="button primary" href="#projects">Explore projects ↗</a>
              <a className="button" href="#contact">Let’s connect</a>
            </div>
            <p className="muted" style={{ marginTop: 25, fontSize: 13 }}>
              University of Sargodha · Pakistan
            </p>
          </div>

          <div style={{ display: "flex", justifyContent: "center" }}>
            {photo ? (
              <img className="profile" src={photo} alt="Profile" />
            ) : (
              <img className="profile" src="/profile.png" alt="Profile" onError={(event) => { event.currentTarget.style.display = "none"; }} />
            )}
          </div>
        </section>

        <section id="about" className="section">
          <span className="tag">01 — About me</span>
          <h2 className="heading">Curiosity drives everything I build.</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 18 }}>
            <p className="muted">
              I’m a Botany student with a growing passion for technology and innovation. I enjoy exploring how plants, ecosystems, and technology connect—and how we can use that knowledge to solve real-world problems.
            </p>
            <p className="muted">
              I’m learning web development and AI while building projects. My long-term goal is to bring technology into plant science, research, and sustainable agriculture.
            </p>
          </div>
        </section>

        <section id="skills" className="section">
          <span className="tag">02 — Skills & interests</span>
          <h2 className="heading">Things I’m exploring.</h2>
          <p className="muted">My growing toolkit across science and technology.</p>
          <div className="grid3">
            {skills.map((skill) => (
              <div className="skill" key={skill}>
                <span style={{ color: currentTheme.accent }}>✦ </span>{skill}
              </div>
            ))}
          </div>
        </section>

        <section id="projects" className="section">
          <span className="tag">03 — Projects</span>
          <h2 className="heading">Things I’ve been building.</h2>
          <p className="muted">Ideas, experiments, and projects along my learning journey.</p>
          <div className="grid3">
            {projects.map((project) => (
              <article className="card project" key={project.id}>
                <div style={{ color: currentTheme.accent, fontSize: 27 }}>✳</div>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <div className="tech">{project.tech}</div>
                {project.link.trim() !== "" && (
                  <a className="button" href={project.link} target="_blank" rel="noreferrer">
                    Visit project ↗
                  </a>
                )}
                {editing && (
                  <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
                    <button className="tiny" onClick={() => editProject(project)}>Edit</button>
                    <button className="tiny" onClick={() => removeProject(project.id)}>Delete</button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        <section id="contact" className="section">
          <span className="tag">04 — Contact</span>
          <h2 className="heading">Let’s connect & grow.</h2>
          <p className="muted" style={{ maxWidth: 620 }}>
            Open to learning, collaboration, research opportunities, and connecting with people who are passionate about science and technology.
          </p>
          <div className="contactgrid">
            <a className="card" href="mailto:hajirasaadullah03@gmail.com" style={{ color: "inherit", textDecoration: "none" }}>
              <h3>✉ Email</h3>
              <p className="muted">Get in touch</p>
            </a>
            <a className="card" href="https://github.com/hajira285" target="_blank" rel="noreferrer" style={{ color: "inherit", textDecoration: "none" }}>
              <h3>⌘ GitHub</h3>
              <p className="muted">Explore my code</p>
            </a>
            <a className="card" href="https://www.linkedin.com/in/hajira-saadullah-414989409/" target="_blank" rel="noreferrer" style={{ color: "inherit", textDecoration: "none" }}>
              <h3>in LinkedIn</h3>
              <p className="muted">Connect professionally</p>
            </a>
          </div>
        </section>

        <footer className="footer">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span>© 2026 Hajira SaadUllah</span>
            <span>Built with curiosity & ☕</span>
          </div>
        </footer>
      </div>
    </main>
  );
}
