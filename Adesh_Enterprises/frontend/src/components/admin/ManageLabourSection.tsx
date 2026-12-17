import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api/client";

export interface LabourItem {
  id: number | string;
  labour_code?: string;
  name: string;
  contact_number: string;
  specialization?: string;
  location?: string;
  daily_wage?: number;
  assigned_project?: string | null;
  manager_id?: number | string | null;
  status?: string;
}

export interface ProjectDropdownOption {
  value: string;
  label: string;
  status: string;
  source: string;
}

export interface ManagerRow {
  id: number | string;
  manager_code?: string;
  name: string;
  contact_number?: string;
  assigned_project?: string | null;
  labours?: LabourItem[];
  teams?: Array<{
    id: number | string;
    daily_rate?: number;
    available_labourers?: number;
    assigned_project?: string | null;
    team_members?: string | Array<{ id?: number | string; name?: string; contact_number?: string }>;
  }>;
  labour_count?: number;
  total_headcount?: number;
  daily_labour_cost?: number;
}

function normalizeLaboursForManager(mgr: ManagerRow, allLabours: LabourItem[]): LabourItem[] {
  const result: LabourItem[] = [];
  const seen = new Set<string>();

  const pushLabour = (item: Partial<LabourItem> | null | undefined, fallbackIdx: number) => {
    if (!item) return;
    const rawName = String(item.name || "").trim();
    const rawContact = String(item.contact_number || "").trim();
    if (!rawName && !rawContact) return;

    const idKey =
      item.id !== undefined && item.id !== null && String(item.id) !== ""
        ? `id:${String(item.id)}`
        : `nc:${rawName.toLowerCase()}|${rawContact}`;

    if (seen.has(idKey)) return;
    seen.add(idKey);

    result.push({
      id: item.id ?? `mgr-${mgr.id}-lab-${fallbackIdx}`,
      labour_code: item.labour_code,
      name: rawName || "Unnamed Labour",
      contact_number: rawContact || "-",
      specialization: item.specialization,
      location: item.location,
      daily_wage: item.daily_wage,
      assigned_project: item.assigned_project ?? mgr.assigned_project ?? null,
      manager_id: item.manager_id ?? mgr.id,
      status: item.status ?? "Assigned",
    });
  };

  if (Array.isArray(mgr.labours)) {
    mgr.labours.forEach((lab, idx) => pushLabour(lab, idx));
  }

  for (let i = 0; i < allLabours.length; i++) {
    const lab = allLabours[i];
    if (
      lab.manager_id !== null &&
      lab.manager_id !== undefined &&
      String(lab.manager_id) === String(mgr.id)
    ) {
      pushLabour(lab, 1000 + i);
    }
  }

  if (result.length === 0 && Array.isArray(mgr.teams)) {
    mgr.teams.forEach((team, tIdx) => {
      let members = team.team_members;
      if (typeof members === "string" && members.trim()) {
        try {
          members = JSON.parse(members);
        } catch {
          members = [];
        }
      }
      if (Array.isArray(members)) {
        members.forEach((m, mIdx) => {
          if (m && typeof m === "object") {
            pushLabour(
              {
                id: m.id ?? `team-${team.id}-m-${mIdx}`,
                name: m.name || "",
                contact_number: m.contact_number || "",
                manager_id: mgr.id,
                assigned_project: team.assigned_project ?? mgr.assigned_project ?? null,
              },
              2000 + tIdx * 50 + mIdx
            );
          }
        });
      }
    });
  }

  return result;
}

function getMgrCount(mgr: ManagerRow, resolvedLabours: LabourItem[]): number {
  if (resolvedLabours.length > 0) {
    return resolvedLabours.length;
  }
  const firstTeam = mgr.teams && mgr.teams.length > 0 ? mgr.teams[0] : undefined;
  if (firstTeam && firstTeam.available_labourers !== undefined && firstTeam.available_labourers !== null) {
    return Number(firstTeam.available_labourers) || 0;
  }
  if (mgr.total_headcount !== undefined && mgr.total_headcount !== null) {
    return Number(mgr.total_headcount) || 0;
  }
  if (mgr.labour_count !== undefined && mgr.labour_count !== null) {
    return Number(mgr.labour_count) || 0;
  }
  return 0;
}

function getMgrRate(mgr: ManagerRow, resolvedLabours: LabourItem[]): number {
  const firstTeam = mgr.teams && mgr.teams.length > 0 ? mgr.teams[0] : undefined;
  if (firstTeam && Number(firstTeam.daily_rate) > 0) {
    return Number(firstTeam.daily_rate);
  }
  const fromLab = resolvedLabours.find((l) => Number(l.daily_wage) > 0);
  if (fromLab && Number(fromLab.daily_wage) > 0) {
    return Number(fromLab.daily_wage);
  }
  return 600;
}

export function ManageLabourSection() {
  const [managers, setManagers] = useState<ManagerRow[]>([]);
  const [labours, setLabours] = useState<LabourItem[]>([]);
  const [projectOptions, setProjectOptions] = useState<ProjectDropdownOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removingLabourId, setRemovingLabourId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // View Labours modal
  const [viewingManagerId, setViewingManagerId] = useState<number | string | null>(null);

  // Edit Assignment modal
  const [editingManagerId, setEditingManagerId] = useState<number | string | null>(null);
  const [projectInputValue, setProjectInputValue] = useState<string>("");
  const [ratePerLabour, setRatePerLabour] = useState<number>(600);
  const [labourQueue, setLabourQueue] = useState<LabourItem[]>([]);
  const [labourCount, setLabourCount] = useState<number>(0);

  const fetchAllData = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);

    try {
      const [mgrRes, labRes, projRes, bldRes, cwRes] = await Promise.all([
        api.get("/admin/managers"),
        api.get("/admin/my-labours").catch(() => null),
        api.get("/admin/projects").catch(() => null),
        api.get("/admin/records/building_contracts").catch(() => null),
        api.get("/admin/records/contract_work_requests").catch(() => null),
      ]);

      const mgrJson = mgrRes?.data;
      const mgrList: ManagerRow[] = Array.isArray(mgrJson?.data)
        ? mgrJson.data
        : Array.isArray(mgrJson)
        ? mgrJson
        : [];
      setManagers(mgrList);

      let labList: LabourItem[] = [];
      if (labRes?.data) {
        const labJson = labRes.data;
        labList = Array.isArray(labJson?.data)
          ? labJson.data
          : Array.isArray(labJson?.allLabours)
          ? labJson.allLabours
          : [];
      } else if (Array.isArray(mgrJson?.allLabours)) {
        labList = mgrJson.allLabours;
      }
      setLabours(labList);

      const combinedProjects: ProjectDropdownOption[] = [];
      const seen = new Set<string>();

      const addEligible = (
        rawName: unknown,
        rawStatus: unknown,
        refCode: unknown,
        source: string
      ) => {
        const name = String(rawName || "").trim();
        const status = String(rawStatus || "").trim();
        if (!name) return;
        const normStatus = status.toLowerCase();
        if (
          normStatus === "accepted" ||
          normStatus === "running" ||
          normStatus === "in progress"
        ) {
          const key = name.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            combinedProjects.push({
              value: name,
              label: refCode ? `${name} (${refCode} - ${status})` : `${name} (${status})`,
              status,
              source,
            });
          }
        }
      };

      if (projRes?.data) {
        const projRows = Array.isArray(projRes.data?.data) ? projRes.data.data : [];
        for (const p of projRows) {
          addEligible(
            p.project_name || p.name || p.title,
            p.project_status || p.status,
            p.project_code || "",
            "projects"
          );
        }
      }

      if (bldRes?.data) {
        const bldRows = Array.isArray(bldRes.data?.data) ? bldRes.data.data : [];
        for (const c of bldRows) {
          const derivedName =
            c.project_name ||
            (c.name && c.building_type
              ? `${c.name} - ${c.building_type}`
              : c.building_type || c.name);
          addEligible(derivedName, c.status, c.reference_code, "building_contracts");
        }
      }

      if (cwRes?.data) {
        const cwRows = Array.isArray(cwRes.data?.data) ? cwRes.data.data : [];
        for (const w of cwRows) {
          const derivedName =
            w.project_name ||
            (w.name && w.work_type ? `${w.name} - ${w.work_type}` : w.work_type || w.name);
          addEligible(derivedName, w.status, w.reference_code, "contract_work_requests");
        }
      }

      for (const m of mgrList) {
        const existingProj = String(m.assigned_project || "").trim();
        if (existingProj && !seen.has(existingProj.toLowerCase())) {
          seen.add(existingProj.toLowerCase());
          combinedProjects.push({
            value: existingProj,
            label: `${existingProj} (Assigned)`,
            status: "Assigned",
            source: "managers",
          });
        }
      }

      setProjectOptions(combinedProjects);
    } catch (err) {
      const axMsg =
        (err as { response?: { status?: number; data?: { message?: string } } })?.response?.data
          ?.message ||
        (err as { response?: { status?: number } })?.response?.status;
      setError(
        axMsg
          ? `Failed to load labour data (${axMsg})`
          : err instanceof Error
          ? err.message
          : "Error loading labour data"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData(false);
  }, []);

  const managerResolvedMap = useMemo(() => {
    const map = new Map<string, LabourItem[]>();
    for (const mgr of managers) {
      map.set(String(mgr.id), normalizeLaboursForManager(mgr, labours));
    }
    return map;
  }, [managers, labours]);

  const viewingManager = useMemo(() => {
    if (viewingManagerId === null) return null;
    const found = managers.find((m) => String(m.id) === String(viewingManagerId));
    if (!found) return null;
    return {
      manager: found,
      resolvedLabours: managerResolvedMap.get(String(found.id)) ?? [],
    };
  }, [managers, viewingManagerId, managerResolvedMap]);

  const editingManager = useMemo(() => {
    if (editingManagerId === null) return null;
    return managers.find((m) => String(m.id) === String(editingManagerId)) ?? null;
  }, [managers, editingManagerId]);

  const occupiedKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const [, list] of managerResolvedMap.entries()) {
      for (const l of list) {
        if (l.id !== undefined && l.id !== null) keys.add(`id:${String(l.id)}`);
        if (l.contact_number) keys.add(`c:${String(l.contact_number).trim()}`);
      }
    }
    for (const l of labours) {
      if (l.manager_id !== null && l.manager_id !== undefined && String(l.manager_id) !== "") {
        keys.add(`id:${String(l.id)}`);
        if (l.contact_number) keys.add(`c:${String(l.contact_number).trim()}`);
      }
    }
    return keys;
  }, [managerResolvedMap, labours]);

  const allAvailableLabours = useMemo(() => {
    return labours.filter((l) => {
      const byId = occupiedKeys.has(`id:${String(l.id)}`);
      const byContact = l.contact_number
        ? occupiedKeys.has(`c:${String(l.contact_number).trim()}`)
        : false;
      return !byId && !byContact;
    });
  }, [labours, occupiedKeys]);

  const modalAvailableLabours = useMemo(() => {
    const queuedIds = new Set(labourQueue.map((l) => String(l.id)));
    const queuedContacts = new Set(
      labourQueue.map((l) => String(l.contact_number || "").trim()).filter(Boolean)
    );
    return allAvailableLabours.filter((l) => {
      if (queuedIds.has(String(l.id))) return false;
      if (l.contact_number && queuedContacts.has(String(l.contact_number).trim())) return false;
      return true;
    });
  }, [allAvailableLabours, labourQueue]);

  const totalChargePerDay = useMemo(() => {
    return (Number(ratePerLabour) || 0) * (Number(labourCount) || 0);
  }, [ratePerLabour, labourCount]);

  const openEditModal = (mgr: ManagerRow) => {
    const resolved = managerResolvedMap.get(String(mgr.id)) ?? [];
    setEditingManagerId(mgr.id);
    setError(null);
    setProjectInputValue(mgr.assigned_project ? String(mgr.assigned_project) : "");

    const existingRate = getMgrRate(mgr, resolved);
    setRatePerLabour(existingRate > 0 ? existingRate : 600);

    setLabourQueue(resolved);
    setLabourCount(resolved.length > 0 ? resolved.length : getMgrCount(mgr, resolved));
  };

  const handleAssignFromAvailableTable = (found: LabourItem) => {
    setLabourQueue((prev) => {
      const exists = prev.some(
        (item) =>
          String(item.id) === String(found.id) ||
          (found.contact_number &&
            String(item.contact_number || "").trim() === String(found.contact_number).trim())
      );
      if (exists) return prev;
      const next = [...prev, found];
      setLabourCount(next.length);
      return next;
    });
  };

  const handleRemoveFromQueue = (labToRemove: LabourItem) => {
    setLabourQueue((prev) => {
      const next = prev.filter(
        (item) =>
          String(item.id) !== String(labToRemove.id) &&
          (!labToRemove.contact_number ||
            String(item.contact_number || "").trim() !==
              String(labToRemove.contact_number).trim())
      );
      setLabourCount(next.length);
      return next;
    });
  };

  const handleRemoveLabourFromManager = async (
    mgr: ManagerRow,
    currentResolved: LabourItem[],
    labourToRemove: LabourItem
  ) => {
    const key = String(labourToRemove.id);
    setRemovingLabourId(key);
    setError(null);

    try {
      const remaining = currentResolved.filter(
        (l) =>
          String(l.id) !== key &&
          (!labourToRemove.contact_number ||
            String(l.contact_number || "").trim() !== String(labourToRemove.contact_number).trim())
      );
      const rate = getMgrRate(mgr, currentResolved) || 600;
      const nextCount = remaining.length;

      const numericIds = remaining
        .map((l) => Number(l.id))
        .filter((n) => !Number.isNaN(n) && n > 0);

      const payload = {
        projectName: String(mgr.assigned_project || "").trim(),
        labour_ids: numericIds,
        daily_rate: rate,
        total_labour_count: nextCount,
        available_labourers: nextCount,
        total_charge_per_day: rate * nextCount,
      };

      const res = await api.post(`/admin/managers/${mgr.id}/assign-labours`, payload);
      const data = res?.data ?? {};
      if (data?.success === false) {
        throw new Error(data?.message || "Failed to remove labour");
      }

      setManagers((prev) =>
        prev.map((m) => {
          if (String(m.id) !== String(mgr.id)) return m;
          return {
            ...m,
            labours: remaining,
            labour_count: nextCount,
            total_headcount: nextCount,
            daily_labour_cost: rate * nextCount,
            teams: Array.isArray(m.teams)
              ? m.teams.map((t, idx) =>
                  idx === 0 ? { ...t, available_labourers: nextCount } : t
                )
              : m.teams,
          };
        })
      );

      await fetchAllData(true);
    } catch (err) {
      const axMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(axMsg || (err instanceof Error ? err.message : "Could not remove labour"));
    } finally {
      setRemovingLabourId(null);
    }
  };

  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingManager) return;

    setSaving(true);
    setError(null);

    try {
      const finalProjectName = projectInputValue.trim();
      const finalCount = Number(labourCount) >= 0 ? Number(labourCount) : labourQueue.length;
      const finalRate = Number(ratePerLabour) || 0;
      const finalTotal = finalRate * finalCount;

      const numericIds = labourQueue
        .map((l) => Number(l.id))
        .filter((n) => !Number.isNaN(n) && n > 0);

      const payload = {
        projectName: finalProjectName,
        assigned_project: finalProjectName || null,
        labour_ids: numericIds,
        daily_rate: finalRate,
        total_labour_count: finalCount,
        available_labourers: finalCount,
        total_charge_per_day: finalTotal,
      };

      const res = await api.post(`/admin/managers/${editingManager.id}/assign-labours`, payload);
      const data = res?.data ?? {};
      if (data?.success === false) {
        throw new Error(data?.message || "Failed to save assignment");
      }

      setEditingManagerId(null);
      await fetchAllData(true);
    } catch (err) {
      const axMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(axMsg || (err instanceof Error ? err.message : "Could not save assignment"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-sm text-slate-600">Loading labour assignments...</div>;
  }

  return (
    <div className="space-y-6 bg-linear-to-b from-slate-50/70 to-white p-6">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 shadow-xs">
          {error}
        </div>
      )}

      {/* MANAGERS TABLE */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 bg-linear-to-r from-indigo-50/70 via-white to-sky-50/60 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">Managers</h2>
          </div>
          <span className="rounded-full bg-indigo-100/80 px-3 py-1 text-xs font-semibold text-indigo-800">
            {managers.length} Active
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200/80 text-sm">
            <thead className="bg-slate-50/90 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3.5">Manager</th>
                <th className="px-6 py-3.5">Assigned Project</th>
                <th className="px-6 py-3.5">Rate / Day</th>
                <th className="px-6 py-3.5">Labours</th>
                <th className="px-6 py-3.5">Total Charge / Day</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {managers.map((mgr) => {
                const resolved = managerResolvedMap.get(String(mgr.id)) ?? [];
                const count = getMgrCount(mgr, resolved);
                const rate = getMgrRate(mgr, resolved);
                const total =
                  Number(mgr.daily_labour_cost) > 0 && !(mgr.teams && mgr.teams.length > 0)
                    ? Number(mgr.daily_labour_cost)
                    : rate * count;

                return (
                  <tr
                    key={mgr.id}
                    className="transition-colors duration-150 hover:bg-indigo-50/45"
                  >
                    <td className="px-6 py-3.5 font-semibold text-slate-900">
                      {mgr.name}
                      {mgr.contact_number ? (
                        <span className="ml-2 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-normal text-slate-600">
                          {mgr.contact_number}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-6 py-3.5 text-slate-700">
                      {mgr.assigned_project ? (
                        <span className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-800 ring-1 ring-inset ring-indigo-200/80">
                          {mgr.assigned_project}
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-700">
                      {"\u20B9"}
                      {rate.toLocaleString("en-IN")}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
                        {count}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-emerald-700">
                      {"\u20B9"}
                      {total.toLocaleString("en-IN")} / day
                    </td>
                    <td className="space-x-2 px-6 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setViewingManagerId(mgr.id)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-slate-400 hover:bg-slate-50"
                      >
                        View Labours
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(mgr)}
                        className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* ALL AVAILABLE LABOURS TABLE */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 bg-linear-to-r from-emerald-50/70 via-white to-teal-50/50 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              All Available Labours
            </h2>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
            {allAvailableLabours.length} Available
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200/80 text-sm">
            <thead className="bg-slate-50/90 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3.5">Labour Name</th>
                <th className="px-6 py-3.5">Contact Number</th>
                <th className="px-6 py-3.5">Specialization / Location</th>
                <th className="px-6 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allAvailableLabours.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-7 text-center text-sm text-slate-400">
                    No available labours right now.
                  </td>
                </tr>
              ) : (
                allAvailableLabours.map((lab) => (
                  <tr
                    key={lab.id}
                    className="transition-colors duration-150 hover:bg-emerald-50/45"
                  >
                    <td className="px-6 py-3.5 font-semibold text-slate-900">{lab.name}</td>
                    <td className="px-6 py-3.5 text-slate-700">{lab.contact_number}</td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {[lab.specialization, lab.location].filter(Boolean).join(" - ") || "-"}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        Available
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* VIEW LABOURS MODAL */}
      {viewingManager && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Assigned Labours - {viewingManager.manager.name}
                </h3>
                <p className="text-xs font-medium text-indigo-700">
                  Project: {viewingManager.manager.assigned_project || "Unassigned"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingManagerId(null)}
                className="rounded-lg px-2.5 py-1 text-base text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                &times;
              </button>
            </div>

            {viewingManager.resolvedLabours.length > 0 ? (
              <ul className="divide-y divide-slate-200 text-sm">
                {viewingManager.resolvedLabours.map((lab) => {
                  const isBusy = removingLabourId === String(lab.id);
                  return (
                    <li
                      key={lab.id}
                      className="flex items-center justify-between gap-3 py-2.5 transition hover:bg-slate-50"
                    >
                      <div>
                        <span className="font-medium text-slate-900">{lab.name}</span>
                        <span className="ml-3 text-slate-600">{lab.contact_number}</span>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleRemoveLabourFromManager(
                            viewingManager.manager,
                            viewingManager.resolvedLabours,
                            lab
                          )
                        }
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                      >
                        {isBusy ? "Removing..." : "Remove"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-slate-400">
                No individual labours currently linked to this manager.
              </p>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingManagerId(null)}
                className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-900"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT ASSIGNMENT MODAL */}
      {editingManager && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]">
          <form
            onSubmit={handleSaveAssignment}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Edit Manager Assignment -{" "}
                  <span className="text-indigo-600">{editingManager.name}</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingManagerId(null)}
                className="rounded-lg px-2.5 py-1 text-base text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                &times;
              </button>
            </div>

            <div className="space-y-5">
              {/* 1. Assign Project */}
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                <label className="mb-2 block text-sm font-semibold text-indigo-950">
                  Assign Project
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <select
                    value={
                      projectOptions.some((o) => o.value === projectInputValue)
                        ? projectInputValue
                        : ""
                    }
                    onChange={(e) => setProjectInputValue(e.target.value)}
                    className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="">-- Select Available Project --</option>
                    {projectOptions.map((opt) => (
                      <option key={`${opt.source}-${opt.value}`} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    placeholder="Type new project name..."
                    value={projectInputValue}
                    onChange={(e) => setProjectInputValue(e.target.value)}
                    className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* 2. Rate of Labour, Count of Labour, Total Charge / Day */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Rate of Labour ({"\u20B9"}/day)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={ratePerLabour}
                    onChange={(e) => setRatePerLabour(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Count of Labour
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={labourCount}
                    onChange={(e) => setLabourCount(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-emerald-800">
                    Total Charge / Day
                  </label>
                  <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-bold text-emerald-700">
                    {"\u20B9"}
                    {totalChargePerDay.toLocaleString("en-IN")} / day
                  </div>
                </div>
              </div>

              {/* 3. Available Labours Table */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-800">
                    Available Labours ({modalAvailableLabours.length})
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                    Click row to assign
                  </span>
                </div>

                {modalAvailableLabours.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-center text-xs text-slate-400">
                    No more available labours to assign.
                  </div>
                ) : (
                  <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                      <thead className="bg-emerald-50/80 text-left text-xs font-semibold uppercase text-emerald-900">
                        <tr>
                          <th className="px-3 py-2">Name</th>
                          <th className="px-3 py-2">Contact Number</th>
                          <th className="px-3 py-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {modalAvailableLabours.map((lab) => (
                          <tr
                            key={lab.id}
                            onClick={() => handleAssignFromAvailableTable(lab)}
                            className="cursor-pointer transition-colors hover:bg-emerald-50"
                          >
                            <td className="px-3 py-2 font-medium text-slate-900">{lab.name}</td>
                            <td className="px-3 py-2 text-slate-600">{lab.contact_number}</td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAssignFromAvailableTable(lab);
                                }}
                                className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-emerald-700"
                              >
                                Assign
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* 4. Assigned Labours Table */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-800">
                    Assigned Labours ({labourQueue.length})
                  </span>
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-800">
                    {labourQueue.length} selected
                  </span>
                </div>

                {labourQueue.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-sm text-slate-400">
                    No labours assigned yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-indigo-200">
                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                      <thead className="bg-indigo-50/80 text-left text-xs font-semibold uppercase text-indigo-900">
                        <tr>
                          <th className="px-3 py-2">Name</th>
                          <th className="px-3 py-2">Contact Number</th>
                          <th className="px-3 py-2 text-right">Remove</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {labourQueue.map((lab) => (
                          <tr key={lab.id} className="transition-colors hover:bg-rose-50/40">
                            <td className="px-3 py-2 font-medium text-slate-900">{lab.name}</td>
                            <td className="px-3 py-2 text-slate-600">{lab.contact_number}</td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() => handleRemoveFromQueue(lab)}
                                className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setEditingManagerId(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Assignment"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default ManageLabourSection;