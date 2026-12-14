"use client";
import { Fragment } from "react";
import type { MenuItem, PracticeAPI, Snapshot } from "./client";
type Props = { api: PracticeAPI; state: Snapshot };

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  // The SVG paths come only from the bundled Lucide icon map.
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: window.infiDental?.icons[name] ?? "" }}
    />
  );
}

export function Sidebar({ api, state }: Props) {
  const active =
    state.page === 26
      ? 1
      : state.page >= 4 && state.page <= 10
        ? 11
        : state.page;
  function item({ id, label, icon }: MenuItem) {
    return (
      <button
        key={id}
        title={label}
        aria-label={label}
        className={active === id ? "on" : ""}
        aria-current={active === id ? "page" : undefined}
        onClick={() => api.go(id)}
      >
        <Icon name={icon} size={19} />
        <span>{label}</span>
        {id === 15 && state.unread > 0 && (
          <span className="count" style={{ marginLeft: "auto" }}>
            {state.unread}
          </span>
        )}
      </button>
    );
  }
  return (
    <aside>
      <div className="logo">
        <svg width="35" height="39" viewBox="0 0 40 44" aria-hidden="true">
          <path
            fill="#6849e9"
            d="M20 5C-3 -7 -1 15 5 25C9 35 8 42 13 42C18 42 15 24 21 24C26 24 23 41 28 41C33 41 33 30 37 19Q44 -3 25 3Z"
          />
          <path
            d="M11 11 Q16 17 27 12"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
        <div>
          Infi<span>Dental</span>
        </div>
      </div>
      <nav aria-label="Practice modules">
        {state.menu.map((group) => (
          <Fragment key={group.name}>
            <small>{group.name}</small>
            {group.items.map(item)}
          </Fragment>
        ))}
      </nav>
      <footer>{item({ id: 22, label: "Settings", icon: "Settings" })}</footer>
    </aside>
  );
}

export function Topbar({ api, state }: Props) {
  return (
    <header>
      <button
        aria-label="Toggle sidebar"
        onClick={() => document.body.classList.toggle("narrow")}
      >
        <Icon name="PanelLeft" size={20} />
      </button>
      <button onClick={api.search} className="search grow">
        <Icon name="Search" />
        Search patients, modules… <span>⌘ K</span>
      </button>
      <div className="grow" />
      <button className="branch" onClick={api.locationMenu}>
        <Icon name="Building2" />
        {state.clinic} Clinic
        <Icon name="ChevronDown" size={14} />
      </button>
      <button
        aria-label="Tasks and reminders"
        className="alert"
        onClick={api.taskModal}
      >
        <Icon name="Bell" size={21} />
      </button>
      <button className="profile" onClick={() => api.go(22)}>
        <span className="avatar">
          {(state.providers[0] || "Dr. Shadab Hashmi")
            .replace(/^Dr\.?\s*/i, "")
            .split(/\s+/)
            .map((w) => w[0])
            .slice(0, 2)
            .join("")
            .toUpperCase() || "SH"}
        </span>
        <div>
          {state.providers[0] || "Dr. Shadab Hashmi"}
          <br />
          <small>{state.clinic} · Practice owner</small>
        </div>
        <Icon name="ChevronDown" size={15} />
      </button>
    </header>
  );
}

export function DashboardControls({ api, state }: Props) {
  return (
    <>
      <div className="overviewTop">
        <h1>Practice overview</h1>
        <div className="tools">
          <button className="btn" onClick={() => api.go(11)}>
            <Icon name="Pill" size={17} />
            Prescriptions
          </button>
          <button className="primary" onClick={api.book}>
            <Icon name="Plus" size={17} />
            New appointment
          </button>
        </div>
      </div>
      <div className="filterline">
        <label>
          Start date
          <input
            type="date"
            value={state.start}
            onChange={({ target: { value } }) => {
              if (value)
                api.changeDates(value, value > state.end ? value : state.end);
            }}
          />
        </label>
        <label>
          End date
          <input
            type="date"
            value={state.end}
            onChange={({ target: { value } }) => {
              if (value)
                api.changeDates(
                  value < state.start ? value : state.start,
                  value,
                );
            }}
          />
        </label>
        <select
          aria-label="Dentist filter"
          value={state.provider}
          onChange={(e) => api.setProvider(e.target.value)}
        >
          {["All providers", ...state.providers].map((provider) => (
            <option key={provider}>{provider}</option>
          ))}
        </select>
        <div className="dategroup">
          {[1, 7, 30].map((days) => (
            <button
              key={days}
              className={state.range === days ? "selected" : ""}
              onClick={() => api.setPeriod(days)}
            >
              {days === 1 ? "Today" : days + " days"}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
