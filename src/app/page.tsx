"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "../lib/auth-client";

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

const palettes: Record<
  ThemeName,
  {
    label: string;
    light: {
      bg: string;
      card: string;
      text: string;
      muted: string;
      accent: string;
      border: string;
    };
    dark: {
      bg: string;
      card: string;
      text: string;
      muted: string;
      accent: string;
      border: string;
    };
  }
> = {
  botanical: {
    label: "Botanical",
    light: {
      bg: "#f4f5ed",
      card: "#ffffff",
      text: "#24392d",
      muted: "#718075",
      accent: "#477252",
      border: "#dce5d9",
    },
    dark: {
      bg: "#101b17",
      card: "#1b2b23",
      text: "#edf7ef",
      muted: "#a5bba9",
      accent: "#8bc49a",
      border: "#344c3c",
    },
  },
  midnight: {
    label: "Midnight",
    light: {
      bg: "#edf1f8",
      card: "#ffffff",
      text: "#17243a",
      muted: "#687994",
      accent: "#477fbd",
      border: "#d6deeb",
    },
    dark: {
      bg: "#101827",
      card: "#1a2639",
      text: "#edf4ff",
      muted: "#9eafc7",
      accent: "#69caff",
      border: "#2d3c53",
    },
  },
  purple: {
    label: "Purple Bloom",
    light: {
      bg: "#f5f0fa",
      card: "#ffffff",
      text: "#352344",
      muted: "#887397",
      accent: "#8957b5",
      border: "#e4d8ef",
    },
    dark: {
      bg: "#1c1427",
      card: "#2b1e39",
      text: "#f5edff",
      muted: "#b9a5cc",
      accent: "#c49be8",
      border: "#49345d",
    },
  },
};

export default function PortfolioPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const userRole = session
    ? (session.user as typeof session.user & { role?: string }).role
    : undefined;

  const isAdmin = userRole === "admin";

  const [projects, setProjects] = useState<Project[]>(defaultProjects);
  const [skills, setSkills] = useState<string[]>(defaultSkills);
  const [photo, setPhoto] = useState("");
  const [theme, setTheme] = useState<ThemeName>("botanical");
  const [mode, setMode] = useState<AppearanceMode>("light");
  const [loaded, setLoaded] = useState(false);

  // IDs of projects saved by the currently signed-in user.
  const [favourites, setFavourites] = useState<number[]>([]);
  const [favouritesLoading, setFavouritesLoading] = useState(false);
  const [favouriteBusyId, setFavouriteBusyId] = useState<number | null>(null);
  const [favouriteMessage, setFavouriteMessage] = useState("");

  useEffect(() => {
    let savedMode: string | null = null;

    try {
      savedMode = localStorage.getItem("hajira-portfolio-mode");
    } catch {
      savedMode = null;
    }

    fetch("/api/portfolio", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Could not load portfolio");
        }
        return response.json();
      })
      .then((data) => {
        const content = (data.content || {}) as Partial<PortfolioState>;

        if (Array.isArray(content.projects)) {
          setProjects(content.projects);
        }

        if (Array.isArray(content.skills)) {
          setSkills(content.skills);
        }

        if (typeof content.photo === "string") {
          setPhoto(content.photo);
        }

        if (
          content.theme &&
          Object.prototype.hasOwnProperty.call(palettes, content.theme)
        ) {
          setTheme(content.theme);
        } else {
          setTheme("botanical");
        }

        // A visitor's own preference takes priority on their device.
        if (savedMode === "dark" || savedMode === "light") {
          setMode(savedMode);
        } else if (content.mode === "dark" || content.mode === "light") {
          setMode(content.mode);
        } else {
          setMode("light");
        }
      })
      .catch((error) => {
        console.error("Portfolio load error:", error);
      })
      .finally(() => {
        setLoaded(true);
      });
  }, []);

  // Load favourites whenever the signed-in account changes.
  useEffect(() => {
    let cancelled = false;

    async function loadFavourites() {
      if (!session) {
        setFavourites([]);
        return;
      }

      setFavouritesLoading(true);

      try {
        const response = await fetch("/api/favourites", {
          cache: "no-store",
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load saved projects.");
        }

        if (!cancelled && Array.isArray(data.favourites)) {
          setFavourites(
            data.favourites
              .map((id: unknown) => Number(id))
              .filter((id: number) => Number.isInteger(id) && id > 0)
          );
        }
      } catch (error) {
        console.error("Favourite loading error:", error);
        if (!cancelled) {
          setFavouriteMessage("Could not load your saved projects. Please refresh.");
        }
      } finally {
        if (!cancelled) {
          setFavouritesLoading(false);
        }
      }
    }

    loadFavourites();

    return () => {
      cancelled = true;
    };
  }, [session?.user.id]);

  const dark = mode === "dark";
  const palette = palettes[theme];
  const colors = dark ? palette.dark : palette.light;

  async function handleLogout() {
    await authClient.signOut();
    router.refresh();
    router.push("/");
  }

  async function handleFavourite(projectId: number) {
    if (!session) {
      router.push("/login");
      return;
    }

    if (favouriteBusyId !== null) return;

    const alreadyFavourited = favourites.includes(projectId);
    setFavouriteBusyId(projectId);
    setFavouriteMessage("");

    try {
      const response = await fetch("/api/favourites", {
        method: alreadyFavourited ? "DELETE" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ projectId }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          router.push("/login");
          return;
        }
        throw new Error(data.message || "Could not update favourite.");
      }

      setFavourites((current) =>
        alreadyFavourited
          ? current.filter((id) => id !== projectId)
          : current.includes(projectId)
            ? current
            : [...current, projectId]
      );

      setFavouriteMessage(
        alreadyFavourited
          ? "Project removed from your saved projects."
          : "Project added to your saved projects."
      );
    } catch (error) {
      console.error("Favourite update error:", error);
      setFavouriteMessage(
        error instanceof Error ? error.message : "Could not update favourite."
      );
    } finally {
      setFavouriteBusyId(null);
    }
  }

  const toggleMode = () => {
    const next: AppearanceMode = dark ? "light" : "dark";

    setMode(next);

    try {
      localStorage.setItem("hajira-portfolio-mode", next);
    } catch (error) {
      console.error("Could not save display preference:", error);
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: colors.bg,
        color: colors.text,
        fontFamily: "Arial,Helvetica,sans-serif",
        transition: "background .25s,color .25s",
      }}
    >
      <style>{`
        *{box-sizing:border-box}
        html{scroll-behavior:smooth}
        body{margin:0}
        .wrap{width:min(1080px,92%);margin:0 auto}
        .nav{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:24px 0}
        .navlinks{display:flex;gap:24px;align-items:center}
        .navlinks a{color:inherit;text-decoration:none;opacity:.8}
        .navlinks a:hover{opacity:1;color:${colors.accent}}
        .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:1px solid ${colors.border};background:${colors.card};color:${colors.text};border-radius:30px;padding:11px 17px;text-decoration:none;cursor:pointer;transition:.2s}
        .btn:hover{transform:translateY(-2px)}
        .btn:disabled{opacity:.6;cursor:not-allowed;transform:none}
        .primary{background:${colors.accent};border-color:${colors.accent};color:white}
        .tag{display:inline-block;border:1px solid ${colors.border};border-radius:30px;padding:7px 12px;color:${colors.accent};background:${colors.card};font-size:12px}
        .hero{display:grid;grid-template-columns:1.15fr .85fr;align-items:center;gap:35px;padding:55px 0 80px}
        .hero h1{font-size:clamp(42px,7vw,76px);letter-spacing:-4px;line-height:1.06;margin:18px 0}
        .muted{color:${colors.muted};line-height:1.8}
        .section{padding:70px 0}
        .heading{font-size:clamp(32px,5vw,48px);letter-spacing:-2px;margin:15px 0}
        .profile{width:290px;height:290px;max-width:100%;object-fit:cover;border-radius:50%;border:8px solid ${colors.card};box-shadow:0 15px 45px #0001}
        .grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin-top:28px}
        .card,.skill{border:1px solid ${colors.border};background:${colors.card};border-radius:20px;padding:23px}
        .project{display:flex;flex-direction:column;gap:14px;min-height:245px}
        .project h3{margin:0;font-size:21px}
        .project p{margin:0;line-height:1.7;color:${colors.muted}}
        .tech{color:${colors.accent};font-size:13px;font-weight:bold}
        .project-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:auto}
        .favourite-btn{min-height:42px}
        .favourite-btn.saved{border-color:${colors.accent};color:${colors.accent}}
        .contactgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px;margin-top:25px}
        .footer{border-top:1px solid ${colors.border};padding:26px 0;color:${colors.muted};font-size:13px}
        @media(max-width:740px){
          .navlinks{display:none}
          .hero{grid-template-columns:1fr;text-align:center;padding-top:40px}
          .hero h1{letter-spacing:-2px}
          .heroactions{justify-content:center}
          .grid3,.contactgrid{grid-template-columns:1fr}
          .section{padding:50px 0}
          .profile{width:235px;height:235px}
          .heading{letter-spacing:-1px}
        }
      `}</style>

      <div className="wrap">
        <nav className="nav">
          <a
            href="#top"
            onClick={(event) => {
              event.preventDefault();

              const now = Date.now();
              const lastTap = Number(
                sessionStorage.getItem("hsLastTap") || 0
              );

              if (now - lastTap < 600 && lastTap !== 0) {
                sessionStorage.removeItem("hsLastTap");
                window.location.href = "/admin";
              } else {
                sessionStorage.setItem("hsLastTap", String(now));
              }
            }}
            style={{
              color: colors.accent,
              fontWeight: 800,
              textDecoration: "none",
              fontSize: 22,
              cursor: "pointer",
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

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            {!isPending && (
              session && !isAdmin ? (
                <>
                  <span className="muted" style={{ fontSize: 13 }}>
                    Welcome, {session.user.name}
                  </span>

                  <button className="btn" onClick={handleLogout}>
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <a className="btn" href="/login">
                    Log in
                  </a>

                  <a className="btn primary" href="/signup">
                    Sign up
                  </a>
                </>
              )
            )}

            <button
              className="btn"
              onClick={toggleMode}
              aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
              title={`Switch to ${dark ? "light" : "dark"} mode`}
            >
              {dark ? "☀️ Light" : "🌙 Dark"}
            </button>
          </div>
        </nav>

        <section className="hero" id="top">
          <div>
            <span className="tag">🌱 Botany × Technology × AI</span>

            <h1>
              Hi, I’m <span style={{ color: colors.accent }}>Hajira</span>{" "}
              SaadUllah.
            </h1>

            <p className="muted" style={{ fontSize: 17, maxWidth: 550 }}>
              BS Botany student exploring the intersection of plant science,
              technology, artificial intelligence, and sustainable agriculture.
            </p>

            <div
              className="heroactions"
              style={{
                display: "flex",
                gap: 12,
                flexWrap: "wrap",
                marginTop: 24,
              }}
            >
              <a className="btn primary" href="#projects">
                Explore projects ↗
              </a>
              <a className="btn" href="#contact">
                Let’s connect
              </a>
            </div>

            <p className="muted" style={{ marginTop: 25, fontSize: 13 }}>
              University of Sargodha · Pakistan
            </p>
          </div>

          <div style={{ display: "flex", justifyContent: "center" }}>
            {photo ? (
              <img className="profile" src={photo} alt="Hajira's profile" />
            ) : (
              <div
                className="profile"
                style={{
                  display: "grid",
                  placeItems: "center",
                  fontSize: 72,
                  color: "white",
                  background: `linear-gradient(135deg,${colors.accent},${colors.muted})`,
                }}
              >
                HS
              </div>
            )}
          </div>
        </section>

        <section id="about" className="section">
          <span className="tag">01 — About me</span>
          <h2 className="heading">Curiosity drives everything I build.</h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))",
              gap: 18,
            }}
          >
            <p className="muted">
              I’m a Botany student with a growing passion for technology and
              innovation. I enjoy exploring how plants, ecosystems, and
              technology connect—and how we can use that knowledge to solve
              real-world problems.
            </p>

            <p className="muted">
              I’m learning web development and AI while building projects. My
              long-term goal is to bring technology into plant science,
              research, and sustainable agriculture.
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
                <span style={{ color: colors.accent }}>✦ </span>
                {skill}
              </div>
            ))}
          </div>
        </section>

        <section id="projects" className="section">
          <span className="tag">03 — Projects</span>
          <h2 className="heading">Things I’ve been building.</h2>
          <p className="muted">
            Ideas, experiments, and projects along my learning journey.
          </p>

          {favouriteMessage && (
            <p className="muted" role="status" aria-live="polite">
              {favouriteMessage}
            </p>
          )}

          {session && favouritesLoading && (
            <p className="muted">Loading your saved projects…</p>
          )}

          <div className="grid3">
            {projects.map((project) => {
              const isFavourited = favourites.includes(project.id);
              const isBusy = favouriteBusyId === project.id;

              return (
                <article className="card project" key={project.id}>
                  <div style={{ color: colors.accent, fontSize: 27 }}>✳</div>
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                  <div className="tech">{project.tech}</div>

                  <div className="project-actions">
                    {project.link.trim() !== "" && (
                      <a
                        className="btn"
                        href={project.link}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Visit project ↗
                      </a>
                    )}

                    <button
                      type="button"
                      className={`btn favourite-btn${isFavourited ? " saved" : ""}`}
                      onClick={() => handleFavourite(project.id)}
                      disabled={isBusy || favouritesLoading}
                      aria-pressed={isFavourited}
                      title={
                        !session
                          ? "Log in to save this project"
                          : isFavourited
                            ? "Remove from saved projects"
                            : "Save this project"
                      }
                    >
                      {isBusy
                        ? "Saving…"
                        : isFavourited
                          ? "♥ Saved"
                          : "♡ Save project"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section id="contact" className="section">
          <span className="tag">04 — Contact</span>
          <h2 className="heading">Let’s connect & grow.</h2>

          <p className="muted" style={{ maxWidth: 620 }}>
            Open to learning, collaboration, research opportunities, and
            connecting with people who are passionate about science and
            technology.
          </p>

          <div className="contactgrid">
            <a
              className="card"
              href="mailto:hajirasaadullah03@gmail.com"
              style={{ color: "inherit", textDecoration: "none" }}
            >
              <h3>✉ Email</h3>
              <p className="muted">Get in touch</p>
            </a>

            <a
              className="card"
              href="https://github.com/hajira285"
              target="_blank"
              rel="noreferrer"
              style={{ color: "inherit", textDecoration: "none" }}
            >
              <h3>⌘ GitHub</h3>
              <p className="muted">Explore my code</p>
            </a>

            <a
              className="card"
              href="https://www.linkedin.com/in/hajira-saadullah-414989409/"
              target="_blank"
              rel="noreferrer"
              style={{ color: "inherit", textDecoration: "none" }}
            >
              <h3>in LinkedIn</h3>
              <p className="muted">Connect professionally</p>
            </a>
          </div>
        </section>

        <footer className="footer">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <span>© 2026 Hajira SaadUllah</span>
            <span>Built with curiosity & ☕</span>
          </div>
        </footer>
      </div>
    </main>
  );
}
