"use client";
import { useEffect, useState } from "react";
import { loadClient, type Snapshot } from "./client";
import { Sidebar, Topbar, DashboardControls } from "./Navigation";
import Loading from "./Loading";

export default function Practice() {
  const [state, setState] = useState<Snapshot | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const sync = () => {
      if (active && window.infiDental) setState(window.infiDental.snapshot);
    };
    window.addEventListener("infidental:render", sync);
    loadClient()
      .then(sync)
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      window.removeEventListener("infidental:render", sync);
    };
  }, []);
  const api = window.infiDental;
  const props = state && api ? { state, api } : null;
  return (
    <>
      {failed ? (
        <div className="loading-screen" role="alert">
          Workspace unavailable.
          <button className="primary" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      ) : !props ? (
        <Loading />
      ) : null}
      {props && <Sidebar {...props} />}
      {props && <Topbar {...props} />}
      <main>
        {props && props.state.page === 0 && <DashboardControls {...props} />}
        <div id="practice-content" />
      </main>
      <dialog id="practice-drawer" />
      <output id="practice-toast" />
      <div id="printout" />
    </>
  );
}
