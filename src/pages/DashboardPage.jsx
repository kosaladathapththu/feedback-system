import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bath,
  BadgeCheck,
  Bell,
  Building2,
  ChartNoAxesCombined,
  CheckCircle2,
  ClipboardList,
  DoorOpen,
  Download,
  Landmark,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPinned,
  MessageSquareText,
  Pencil,
  Plus,
  RefreshCw,
  QrCode,
  Search,
  KeyRound, UserPlus,
  Star,
  TriangleAlert,
  UtensilsCrossed,
  Users,
  Waves,
  X,
} from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Brand from "../components/Brand";
import LoadingState from "../components/LoadingState";
import {
  getFeedback,
  openAutoReplyDraft,
  updateFeedback,
} from "../services/feedbackService";
import {
  getLocations,
  getUsers,
  saveLocation,
} from "../services/managementService";
import { allFeedbackCategories, getCategoryCounts } from "../utils/feedback";

import {api} from "../services/api"
const zoneLabels = {
  apartment: "Apartment",
  restaurant: "Restaurant",
  pool: "Pool",
  headOffice: "Head Office",
  lobbyArea: "Lobby Area",
  washroom: "Washroom",
};
const feedbackLocationZones = [
  { value: "apartment", label: "Apartment", icon: Building2 },
  { value: "restaurant", label: "Restaurant", icon: UtensilsCrossed },
  { value: "pool", label: "Pool", icon: Waves },
  { value: "headOffice", label: "Head Office", icon: Landmark },
  { value: "lobbyArea", label: "Lobby Area", icon: DoorOpen },
  { value: "washroom", label: "Washroom", icon: Bath },
];
const zones = [
  { value: "apartment", label: "Apartment" },
  { value: "restaurant", label: "Restaurant" },
  { value: "pool", label: "Pool" },
  { value: "headOffice", label: "Head Office" },
  { value: "lobbyArea", label: "Lobby Area" },
  { value: "washroom", label: "Washroom" },
];
const dateLabel = (v) =>
  v?.toDate
    ? v.toDate().toLocaleDateString()
    : v
      ? new Date(v).toLocaleDateString()
      : "Today";
function Modal({ children, onClose }) {
 useEffect(()=>{const close=e=>{if(e.key==="Escape")onClose()};window.addEventListener("keydown",close);return ()=>window.removeEventListener("keydown",close)},[onClose])
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section role="dialog" aria-modal="true" className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <button aria-label="Close" autoFocus className="modal-close" onClick={onClose}>
          <X />
        </button>
        {children}
      </section>
    </div>
  );
}
function Metric({ label, value, detail, Icon, onClick }) {
  return (
    <button type="button" className="metric" onClick={onClick}>
      <Icon />
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
        <p>{detail}</p>
      </div>
    </button>
  );
}
export default function DashboardPage({user:current}) {
  const [tab, setTab] = useState("overview"),
    [feedback, setFeedback] = useState([]),
    [locations, setLocations] = useState([]),
    [users, setUsers] = useState([]),
    [loading, setLoading] = useState(true),
    [selected, setSelected] = useState(null),
    [locationForm, setLocationForm] = useState(null),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState("all"),
    [categoryFilter, setCategoryFilter] = useState("all"),
    [locationFilter, setLocationFilter] = useState("all"),
    [notice, setNotice] = useState(""),
    [showNotifications, setShowNotifications] = useState(false),
    [seenFeedback, setSeenFeedback] = useState(
      () =>
        new Set(
          JSON.parse(localStorage.getItem("supun-seen-feedback") || "[]"),
        ),
  );
  const categorySummary = useMemo(() => getCategoryCounts(feedback), [feedback]);
  const urgentFeedback = useMemo(
    () =>
      feedback
        .filter((item) => item.urgent && item.status !== "resolved")
        .slice(0, 3),
    [feedback],
  );
  const urgentActions = useMemo(
    () => feedback.filter((item) => item.urgent && item.status !== "resolved"),
    [feedback],
  );
  const positiveFeedback = useMemo(
    () => feedback.filter((item) => item.rating >= 4).slice(0, 3),
    [feedback],
  );
  const urgentCategories = useMemo(
    () => getCategoryCounts(urgentFeedback).slice(0, 4),
    [urgentFeedback],
  );
  const positiveCategories = useMemo(
    () => getCategoryCounts(positiveFeedback).slice(0, 4),
    [positiveFeedback],
  );
  const locationSummary = useMemo(
    () =>
      feedbackLocationZones.map((zone) => {
        const count = feedback.filter((item) => {
          const zoneValue = item.zone || item.locationName?.toLowerCase();
          return (
            zoneValue === zone.value ||
            (zoneValue && zoneValue.includes(zone.label.toLowerCase()))
          );
        }).length;
        return { ...zone, count };
      }),
    [feedback],
  );
  const load = async () => {
    setLoading(true);
    try {
      const [f, l, u] = await Promise.all([
        getFeedback(),
        getLocations(),
        getUsers(),
      ]);
      setFeedback(f);
      setLocations(l);
      setUsers(u);
    } catch (e) {
      setNotice(e.message || "Could not load management data.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const filtered = useMemo(
    () =>
      feedback.filter(
        (f) =>
          (status === "all" || f.status === status) &&
          (categoryFilter === "all" ||
            (f.categories || []).includes(categoryFilter)) &&
          (locationFilter === "all" || f.locationId === locationFilter) &&
          `${f.feedbackId} ${f.locationName} ${f.comment} ${f.categories?.join(" ")}`
            .toLowerCase()
            .includes(search.toLowerCase()),
      ),
    [feedback, status, categoryFilter, locationFilter, search],
  );
  const selectedLocation = locations.find((loc) => loc.code === locationFilter);
  const selectedLocationFeedback = feedback.filter(
    (item) => item.locationId === locationFilter,
  );
  const selectedLocationAverage = selectedLocationFeedback.length
    ? (
        selectedLocationFeedback.reduce((sum, item) => sum + item.rating, 0) /
        selectedLocationFeedback.length
      ).toFixed(1)
    : "—";
  const showLocationRatings = (loc) => {
    setLocationFilter(loc.code);
    setStatus("all");
    setCategoryFilter("all");
    setSearch("");
    setTab("feedback");
  };
  const avg = feedback.length
      ? (feedback.reduce((n, f) => n + f.rating, 0) / feedback.length).toFixed(
          1,
        )
      : "—",
    open = feedback.filter((f) => f.status !== "resolved").length,
    urgent = feedback.filter((f) => f.urgent && f.status !== "resolved").length,
    unseen = feedback
      .filter((f) => !seenFeedback.has(f.feedbackId))
      .slice(0, 8);
  const markAllViewed = () => {
    const ids = feedback.map((f) => f.feedbackId);
    localStorage.setItem("supun-seen-feedback", JSON.stringify(ids));
    setSeenFeedback(new Set(ids));
  };
  const saveCase = async (changes) => {
    try {
      await updateFeedback(selected.id, changes);
      setFeedback((all) =>
        all.map((f) => (f.id === selected.id ? { ...f, ...changes } : f)),
      );
      setSelected(null);setNotice("Update saved to the guest tracking page.");
    } catch (e) {
      setNotice(e.message);
    }
  };
  const saveLoc = async (e) => {
    e.preventDefault();
    try {
      await saveLocation(locationForm);setLocations(await getLocations());setLocationForm(null);
      setNotice("Location saved.");
    } catch (e2) {
      setNotice(e2.message);
    }
  };
  if (loading)
    return (
      <main className="dashboard">
        <LoadingState label="Loading management data…" />
      </main>
    );
  const nav = [
    ["overview", "Overview", LayoutDashboard],
    ["feedback", "Feedback", MessageSquareText],
    ["urgent", "Urgent actions", TriangleAlert],
    ["analytics", "Analytics", ChartNoAxesCombined],
    ["categories", "Categories", ChartNoAxesCombined],
    ["locations", "Locations", MapPinned],
    ["team", current.role==="admin"?"Team":"My account", Users],
  ];
  return (
    <main className="dashboard">
      <aside>
        <Brand light />
        <nav>
          {nav.map(([id, label, Icon]) => (
            <button
              key={id}
              className={tab === id ? "active" : ""}
              onClick={() => setTab(id)}
            >
              <Icon />
              {label}
              {id === "urgent" && urgentActions.length > 0 && (
                <span className="nav-count" aria-label={`${urgentActions.length} urgent actions`}>
                  {urgentActions.length > 99 ? "99+" : urgentActions.length}
                </span>
              )}
            </button>
          ))}
        </nav>
      <button onClick={async()=>{await api("logout");window.location.replace("/login")}}><LogOut/> Sign out</button></aside>
      <section className="dash-main">
        <header>
          <div>
            <p className="eyebrow">Management portal</p>
            <h1>
              {tab === "overview"
                ? "Guest experience overview"
                : tab === "urgent"
                  ? "Urgent actions"
                : tab==="team"&&current.role!=="admin"?"My account": tab[0].toUpperCase() + tab.slice(1)}
            </h1>
          </div>
          <div className="notification-wrap"><button className="icon-button" onClick={load} aria-label="Refresh dashboard" title="Refresh dashboard"><RefreshCw size={18}/></button>
            <button
              className="icon-button notification-button"
              aria-label="Notifications"
              onClick={() => setShowNotifications((show) => !show)}
            >
              <Bell />
              {unseen.length > 0 && (
                <span className="notification-count">
                  {unseen.length > 9 ? "9+" : unseen.length}
                </span>
              )}
            </button>
            {showNotifications && (
              <section className="notification-panel">
                <div>
                  <strong>New feedback</strong>
                  {unseen.length > 0 && (
                    <button className="text-button" onClick={markAllViewed}>
                      Mark all viewed
                    </button>
                  )}
                </div>
                {unseen.length ? (
                  <ul>
                    {unseen.map((item) => (
                      <li key={item.feedbackId}>
                        <button
                          onClick={() => {
                            setSelected(item);
                            setShowNotifications(false);
                          }}
                        >
                          <span className="notification-star">
                            <Star fill="currentColor" /> {item.rating}
                          </span>
                          <span>
                            <b>{item.locationName}</b>
                            <small>
                              {item.categories?.join(", ") || "New feedback"} ·{" "}
                              {dateLabel(item.createdAt)}
                            </small>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>You're all caught up.</p>
                )}
              </section>
            )}
          </div>
        </header>
        {notice && (
          <div className="notice" role="status">
            {notice}
            <button onClick={() => setNotice("")}>
              <X size={15} />
            </button>
          </div>
        )}
        {tab === "overview" && (
          <>
            <div className="metrics">
              <Metric
                label="Total feedback"
                value={feedback.length}
                detail="All recorded responses"
                Icon={ClipboardList}
                onClick={() => {
                  setStatus("all");
                  setTab("feedback");
                }}
              />
              <Metric
                label="Average rating"
                value={avg}
                detail="Out of five stars"
                Icon={Star}
                onClick={() => setTab("analytics")}
              />
              <Metric
                label="Open cases"
                value={open}
                detail="Need follow-up"
                Icon={MessageSquareText}
                onClick={() => {
                  setTab("urgent");
                }}
              />
              <Metric
                label="Urgent attention"
                value={urgent}
                detail="Prioritize these today"
                Icon={Bell}
                onClick={() => {
                  setStatus("open");
                  setTab("feedback");
                }}
              />
            </div>
            <section className="sentiment-board" aria-label="Feedback highlights">
              <article className="sentiment-column urgent-insights">
                <div className="sentiment-heading">
                  <span className="sentiment-icon"><TriangleAlert /></span>
                  <div>
                    <p>Needs attention</p>
                    <h2>Urgent feedback</h2>
                  </div>
                  <strong>{urgentFeedback.length}</strong>
                </div>
                <div className="sentiment-list">
                  {urgentFeedback.length ? (
                    urgentFeedback.map((item) => (
                      <button
                        type="button"
                        className="sentiment-feedback"
                        key={item.id}
                        onClick={() => setSelected(item)}
                      >
                        <span className="sentiment-rating"><Star fill="currentColor" /> {item.rating}</span>
                        <span>
                          <b>{item.locationName}</b>
                          <small>{item.categories?.join(", ") || "Guest feedback"}</small>
                        </span>
                        <small>{dateLabel(item.createdAt)}</small>
                      </button>
                    ))
                  ) : (
                    <p className="sentiment-empty">No urgent cases right now.</p>
                  )}
                </div>
                <div className="category-pills">
                  <span>Top urgent categories</span>
                  {urgentCategories.length ? (
                    urgentCategories.map(({ name, count }) => (
                      <button
                        type="button"
                        key={name}
                        onClick={() => {
                          setCategoryFilter(name);
                          setStatus("all");
                          setTab("feedback");
                        }}
                      >
                        {name} <b>{count}</b>
                      </button>
                    ))
                  ) : (
                    <small>Nothing to prioritise.</small>
                  )}
                </div>
              </article>

              <article className="sentiment-column positive-insights">
                <div className="sentiment-heading">
                  <span className="sentiment-icon"><BadgeCheck /></span>
                  <div>
                    <p>Celebrate what works</p>
                    <h2>Positive feedback</h2>
                  </div>
                  <strong>{positiveFeedback.length}</strong>
                </div>
                <div className="sentiment-list">
                  {positiveFeedback.length ? (
                    positiveFeedback.map((item) => (
                      <button
                        type="button"
                        className="sentiment-feedback"
                        key={item.id}
                        onClick={() => setSelected(item)}
                      >
                        <span className="sentiment-rating"><Star fill="currentColor" /> {item.rating}</span>
                        <span>
                          <b>{item.locationName}</b>
                          <small>{item.categories?.join(", ") || "Guest feedback"}</small>
                        </span>
                        <small>{dateLabel(item.createdAt)}</small>
                      </button>
                    ))
                  ) : (
                    <p className="sentiment-empty">Positive feedback will appear here.</p>
                  )}
                </div>
                <div className="category-pills">
                  <span>Top positive categories</span>
                  {positiveCategories.length ? (
                    positiveCategories.map(({ name, count }) => (
                      <button
                        type="button"
                        key={name}
                        onClick={() => {
                          setCategoryFilter(name);
                          setStatus("all");
                          setTab("feedback");
                        }}
                      >
                        {name} <b>{count}</b>
                      </button>
                    ))
                  ) : (
                    <small>Waiting for more feedback.</small>
                  )}
                </div>
              </article>
            </section>
            <section className="panel">
              <h2>Feedback locations</h2>
              <div className="location-icon-grid">
                {locationSummary.map(({ value, label, icon: Icon, count }) => (
                  <button
                    key={value}
                    type="button"
                    className="location-icon-card"
                    onClick={() => {
                      setCategoryFilter(value);
                      setStatus("all");
                      setTab("feedback");
                    }}
                  >
                    <span className="location-icon-badge">{count}</span>
                    <Icon size={26} />
                    <strong>{label}</strong>
                  </button>
                ))}
              </div>
            </section>
            <section className="panel">
              <h2>Recent feedback</h2>
              <FeedbackTable
                rows={feedback.slice(0, 5)}
                onSelect={setSelected}
              />
            </section>
          </>
        )}
        {tab === "feedback" && (
          <section className="panel full">
            {selectedLocation && (
              <div className="location-rating-summary">
                <div>
                  <MapPinned />
                  <span>
                    <small>Ratings for</small>
                    <strong>{selectedLocation.name}</strong>
                  </span>
                </div>
                <div className="location-rating-score">
                  <Star />
                  <strong>{selectedLocationAverage}</strong>
                  <small>{selectedLocationFeedback.length} responses</small>
                </div>
                <button type="button" onClick={() => setLocationFilter("all")}>
                  View all locations
                </button>
              </div>
            )}
            <div className="toolbar">
              <div className="search">
                <Search />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search feedback"
                />
              </div>
              <div className="filter-row">
                <select
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                >
                  <option value="all">All locations</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.code}>{loc.name}</option>
                  ))}
                </select>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="all">All statuses</option>
                  <option value="open">Open</option>
                  <option value="in_progress">In progress</option>
                  <option value="resolved">Resolved</option>
                </select>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="all">All categories</option>
                  {allFeedbackCategories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <FeedbackTable rows={filtered} onSelect={setSelected} />
          </section>
        )}
        {tab === "urgent" && (
          <section className="panel full urgent-actions-panel">
            <div className="urgent-actions-heading">
              <span><TriangleAlert /></span>
              <div>
                <p className="eyebrow">Priority queue</p>
                <h2>Urgent actions</h2>
                <p>Feedback marked for immediate management attention.</p>
              </div>
              <strong>{urgentActions.length}</strong>
            </div>
            <FeedbackTable rows={urgentActions} onSelect={setSelected} />
          </section>
        )}
        {tab === "analytics" && (
          <section className="panel">
            <h2>Rating overview</h2>
            <div className="chart">
              <ResponsiveContainer>
                <BarChart
                  data={[
                    {
                      label: "1 star",
                      responses: feedback.filter((f) => f.rating === 1).length,
                    },
                    {
                      label: "2 stars",
                      responses: feedback.filter((f) => f.rating === 2).length,
                    },
                    {
                      label: "3 stars",
                      responses: feedback.filter((f) => f.rating === 3).length,
                    },
                    {
                      label: "4 stars",
                      responses: feedback.filter((f) => f.rating === 4).length,
                    },
                    {
                      label: "5 stars",
                      responses: feedback.filter((f) => f.rating === 5).length,
                    },
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="responses"
                    fill="#bb8f45"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}
        {tab === "categories" && (
          <section className="panel full">
            <h2>Top feedback categories</h2>
            <div className="location-icon-grid">
              {categorySummary.length ? (
                categorySummary.map(({ name, count }) => (
                  <button
                    key={name}
                    type="button"
                    className="location-icon-card"
                    onClick={() => {
                      setCategoryFilter(name);
                      setStatus("all");
                      setTab("feedback");
                    }}
                  >
                    <span className="location-icon-badge">{count}</span>
                    <ChartNoAxesCombined size={26} />
                    <strong>{name}</strong>
                  </button>
                ))
              ) : (
                <p className="empty-copy">No category data yet.</p>
              )}
            </div>
          </section>
        )}
        {tab === "locations" && (
          <section className="panel full">
            <div className="toolbar">
              <p>
                Active locations have a QR link guests can scan to submit
                feedback.
              </p>
              <button hidden={!current.canManageLocations} className="primary" onClick={() => setLocationForm({
                    code: "",
                    name: "",
                    zone: "apartment",
                    floor: "",
                    active: true,
                  })
                }
              >
                <Plus />
                Add location
              </button>
            </div>
            <div className="location-grid">
              {locations.map((loc) => (
                <article
                  className="location-card clickable"
                  key={loc.id}
                  role="button"
                  tabIndex="0"
                  title={`View ratings for ${loc.name}`}
                  onClick={() => showLocationRatings(loc)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      showLocationRatings(loc);
                    }
                  }}
                >
                  <MapPinned />
                  <span
                    className={loc.active ? "status active-status" : "status"}
                  >
                    {loc.active ? "Active" : "Inactive"}
                  </span>
                  <h2>{loc.name}</h2>
                  <p>
                    {loc.code} · {zoneLabels[loc.zone] || loc.zone} · {loc.floor || "—"}
                  </p>
                  <button
                    className="text-button view-ratings-button"
                    onClick={(event) => {
                      event.stopPropagation();
                      showLocationRatings(loc);
                    }}
                  >
                    <Star />
                    View ratings
                  </button>
                  <button hidden={!current.canManageLocations} className="text-button" onClick={(event)=>{event.stopPropagation();setLocationForm(loc);
                    }}
                  >
                    <Pencil />
                    Edit
                  </button>
                  <button
                    className="text-button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setLocationForm({ ...loc, showQr: true });
                    }}
                  >
                    <QrCode />
                    QR code
                  </button>
                </article>
              ))}
            </div>
          </section>
        )}
        {tab === "team" && <Team current={current} users={users} setUsers={setUsers} notify={setNotice}/>}
      </section>
      {selected && (
        <CaseModal
          item={selected}
          onClose={() => setSelected(null)}
          onSave={current.canResolve?saveCase:null}
        />
      )}{" "}
      {locationForm && (
        <LocationModal
          value={locationForm}
          onClose={() => setLocationForm(null)}
          onChange={setLocationForm}
          onSave={saveLoc}
        />
      )}
    </main>
  );
}
function FeedbackTable({ rows, onSelect }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Reference</th>
            <th>Location</th>
            <th>Rating</th>
            <th>Category</th>
            <th>Status</th>
            <th>Received</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} tabIndex={0} onKeyDown={e=>{if(e.key==="Enter")onSelect(row)}} onClick={() => onSelect(row)}>
              <td>
                <strong>{row.feedbackId}</strong>
                {row.urgent && <span className="urgent-tag">Urgent</span>}
              </td>
              <td>{row.locationName}</td>
              <td className="rating">
                <Star fill="currentColor" /> {row.rating}
              </td>
              <td>{row.categories?.join(", ")}</td>
              <td>
                <span className={`status ${row.status}`}>
                  {row.status.replace("_", " ")}
                </span>
              </td>
              <td>{dateLabel(row.createdAt)}</td>
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan="6" className="empty-copy">
                No feedback here yet. Check your filters or refresh for new responses.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
function MailIcon(props) {
  return <Mail {...props} />;
}

function CaseModal({ item, onClose, onSave }) {
  const [note, setNote] = useState(item.resolutionNote || ""),
    [state, setState] = useState(item.status);
  return (
    <Modal onClose={onClose}>
      <p className="eyebrow">Feedback case</p>
      <h2>{item.feedbackId}</h2>
      <p className="muted">
        {item.locationName} · {dateLabel(item.createdAt)}
      </p>
      <p className="case-rating">
        <Star fill="currentColor" /> {item.rating}/5
      </p>
      <p>
        <strong>Categories:</strong> {item.categories?.join(", ")}
      </p>
      <p>{[item.customerName,item.email,item.phone].filter(Boolean).join(" · ")}</p><p>{item.otherDetail}</p>{item.comment && <blockquote>{item.comment}</blockquote>}
      {!onSave?<><p>Status · {item.status.replace("_"," ")}</p><p>{item.resolutionNote}</p><small>Read-only access</small></>:<>
      <label>
        Case status
        <select value={state} onChange={(e) => setState(e.target.value)}>
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="resolved">Resolved</option>
        </select>
      </label>
      <label>
        Team update (visible to guest)
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Record actions taken…"
        />
      </label>
      <button
        className="primary"
        onClick={() => onSave({ status: state, resolutionNote: note })}
      >
        <CheckCircle2 />
        Save case
      </button>
      <button
        className="secondary"
        type="button"
        onClick={() =>
          openAutoReplyDraft({
            feedback: item,
            status: state,
            comment: note,
          })
        }
      >
        <MailIcon />
        Open status reply
      </button></>}
    </Modal>
  );
}
function drawFeedbackSign(canvas, qr, location, url) {
  const ctx = canvas.getContext("2d");
  const pine = "#123e36";
  const white = "#ffffff";
  function line(text, y, size, weight = 400, color = pine) {
    ctx.font = `${weight} ${size}px Arial, sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.fillText(text, 720, y, 1320);
  }
  const floor = String(location.floor || "").trim();
  const level = /^\d+$/.test(floor) ? `Floor ${floor}` :
    floor === "Ground" ? "Ground floor" : floor === "Roof" ? "Rooftop" : floor;
  const zone = zoneLabels[location.zone] || location.zone;
  const details = [location.name.toLowerCase().includes(zone.toLowerCase()) ? "" : zone,
    level, location.code].filter(Boolean).join("   •   ");

  ctx.fillStyle = white;
  ctx.fillRect(0, 0, 1440, 1920);
  ctx.fillStyle = pine;
  ctx.fillRect(0, 0, 1440, 320);
  line("SUPUN ARCADE", 105, 53, 700, "#e8cb8e");
  line("Scan to give feedback", 245, 108, 700, white);
  line(location.name, 452, 86, 700);
  line(details, 540, 48);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qr, 208, 575, 1024, 1024);
  line("Point your phone camera at the QR code.", 1650, 56, 700);
  line("Tap the link to tell us about your visit.", 1730, 52);
  ctx.fillStyle = "#edf5f1";
  ctx.fillRect(0, 1780, 1440, 140);
  line(url, 1868, 46, 700);
}

function LocationModal({ value, onClose, onChange, onSave }) {
  const qrCanvas = useRef(null);
  const signCanvas = useRef(null);
  const url = `${window.location.origin}/f/${value.code}`;
  useEffect(() => {
    if (value.showQr) drawFeedbackSign(signCanvas.current, qrCanvas.current, value, url);
  }, [value, url]);
  function downloadQr() {
    const link = document.createElement("a");
    link.href = signCanvas.current.toDataURL("image/png");
    link.download = `feedback-${value.code}.png`;
    link.click();
  }
  if (value.showQr)
    return (
      <Modal onClose={onClose}>
        <p className="eyebrow">Location QR code</p>
        <div hidden>
          <QRCodeCanvas
            ref={qrCanvas}
            value={url}
            size={1024}
            marginSize={4}
          />
        </div>
        <canvas
          ref={signCanvas}
          width={1440}
          height={1920}
          style={{ display: "block", width: "min(100%, 45vh)", margin: "16px auto" }}
          aria-label={`Scan to give feedback for ${value.name}, ${value.code}, ${value.floor || ""}`}
          role="img"
        />
        <p className="muted" style={{ overflowWrap: "anywhere" }}>{url}</p>
        <button type="button" className="primary" onClick={downloadQr}>
          <Download size={18} />
          Download QR sign (PNG)
        </button>
      </Modal>
    );
  return (
    <Modal onClose={onClose}>
      <p className="eyebrow">{value.id ? "Edit" : "New"} location</p>
      <h2>Location details</h2>
      <form className="modal-form" onSubmit={onSave}>
        <label>
          Location name
          <input
            required
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
          />
        </label>
        <label>
          Location code
          <input
            required
            readOnly={Boolean(value.id)} value={value.code}
            onChange={(e) =>
              onChange({ ...value, code: e.target.value.toUpperCase() })
            }
          />
        </label>
        <label>
          Zone
          <select
            value={value.zone}
            onChange={(e) => onChange({ ...value, zone: e.target.value })}
          >
            {zones.map((z) => (
              <option key={z.value} value={z.value}>
                {z.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Floor / area
          <input
            value={value.floor}
            onChange={(e) => onChange({ ...value, floor: e.target.value })}
          />
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={value.active}
            onChange={(e) => onChange({ ...value, active: e.target.checked })}
          />{" "}
          Accept feedback responses
        </label>
        <button className="primary">
          <CheckCircle2 />
          Save location
        </button>
      </form>
    </Modal>
  );
}

function Team({current,users,setUsers,notify}){
  const [editing,setEditing]=useState(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState("")
  const admin=current.role==="admin"
  const [roles,setRoles]=useState([])
  const [creating,setCreating]=useState(false)
  useEffect(()=>{
    if(admin) api("roles").then(setRoles).catch(e=>notify(e.message))
  },[admin,notify])
  async function createRole(event){
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    setBusy(true)
    setError("")
    try{
      setRoles(await api("createRole",{name:form.get("name"),canResolve:form.has("resolve"),canManageLocations:form.has("locations")}))
      setCreating(false)
      notify("Role created. Select it when adding or editing a user.")
    }catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  const me=users.find(u=>u.id===current.id)||current
  const adding=!editing?.id
  const self=editing?.id===current.id
  function open(person){
    setError("")
    setEditing(person)
  }
  async function save(event){
    event.preventDefault()
    const {confirm,...data}=Object.fromEntries(new FormData(event.currentTarget))
    if(confirm!==data.password) return setError("The new passwords do not match.")
    setBusy(true)
    setError("")
    try{
      await api(adding?"add":"credentials",{...data,id:editing.id})
      setEditing(null)
      notify(adding?"User added.":"Account updated.")
      setUsers(await getUsers())
    }catch(issue){
      setError(issue.message)
      notify(issue.message)
    }finally{setBusy(false)}
  }
  return <section className="panel full team-panel">
    <div className="account-bar">
      <span className="account-avatar">{me.name?.slice(0,1)}</span>
      <div><small>Signed in as</small><h2>{me.name}</h2><span>{me.email}</span></div>
      <button className="secondary" onClick={()=>open(me)}><KeyRound size={17}/> Change credentials</button>
    </div>
    {admin&&<>
      <div className="team-heading">
        <div><h2>Team access</h2><p>Assign a role to control what each person can do.</p></div>
        <button className="secondary" onClick={()=>{setError("");setCreating(true)}}><KeyRound size={17}/> Create role</button>
        <button className="primary" onClick={()=>open({})}><UserPlus size={18}/> Add user</button>
      </div>
      <details className="role-list">
        <summary>Roles and permissions ({roles.length})</summary>
        {roles.map(r=><div key={r.id}><strong>{r.name}</strong><span>{r.canResolve?"Update feedback":"View feedback"} · {r.canManageLocations?"Manage locations":"View locations"}{r.id==="admin"?" · Manage team":""}</span></div>)}
      </details>
      {creating&&<Modal onClose={()=>{if(!busy)setCreating(false)}}>
        <p className="eyebrow">Team access</p><h2>Create role</h2>
        <form className="account-form role-form" onSubmit={createRole}>
          <label>Role name<input name="name" required maxLength={60} placeholder="e.g. Front desk"/></label>
          <p>All roles can view feedback, guest contact details, analytics and locations. Only administrators manage users and roles.</p>
          <label className="permission"><input type="checkbox" name="resolve"/> Update and resolve feedback</label>
          <label className="permission"><input type="checkbox" name="locations"/> Add and edit locations</label>
          {error&&<p className="field-error" role="alert">{error}</p>}
          <button className="primary" disabled={busy}>{busy?"Creating…":"Create role"}</button>
        </form>
      </Modal>}
      <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Access</th><th>Actions</th></tr></thead>
        <tbody>{users.map(u=><tr key={u.id}>
          <td><strong>{u.name}</strong>{u.id===current.id?" (you)":""}</td>
          <td>{u.email}</td><td>{roles.find(r=>r.id===u.role)?.name||u.role}</td>
          <td><span className={u.active?"status active-status":"status"}>{u.active?"Active":"Inactive"}</span></td>
          <td><button className="text-button" aria-label={"Edit "+u.name} onClick={()=>open(u)}><Pencil size={15}/> Edit</button></td>
        </tr>)}</tbody>
      </table></div>
    </>}
    {editing&&<Modal onClose={()=>{if(!busy)setEditing(null)}}>
      <p className="eyebrow">{self?"My account":"Team access"}</p>
      <h2>{adding?"Add user":self?"Change credentials":"Edit user"}</h2>
      <form className="modal-form account-form" onSubmit={save}>
        <label>Full name<input required name="name" maxLength={100} defaultValue={editing.name}/></label>
        <label>Login email<input type="email" required name="email" maxLength={254} defaultValue={editing.email}/></label>
        {!self&&<label>Role<select required name="role" defaultValue={editing.role||"manager"}>
          {roles.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
        </select></label>}
        <label>{adding?"Initial password":"New password"}<input name="password" required={adding} type="password" minLength={8} maxLength={256} autoComplete="new-password" placeholder="At least 8 characters"/></label>
        {!adding&&<small>Leave both new password fields blank to keep the existing password.</small>}
        <label>Confirm {adding?"initial":"new"} password<input name="confirm" type="password" required={adding} autoComplete="new-password"/></label>
        {!adding&&<label>Your current password<input name="currentPassword" type="password" required autoComplete="current-password" placeholder="Verify your own identity"/></label>}
        {error&&<p role="alert" className="field-error">{error}</p>}
        <button className="primary" disabled={busy}>{busy?"Saving…":adding?"Add user":"Save changes"}</button>
      </form>
    </Modal>}
  </section>
}
