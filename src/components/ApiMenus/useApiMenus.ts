import { useImperativeHandle, useState, type Ref } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "../../auth/sessionStore";
import {
  menusQuery,
  menuQuery,
  buildSavedMenuReport,
  type SavedMenu,
} from "../../api/menus";
import type { ReportModel } from "../PdfReportDocument/reportModel";
import { errorMessage } from "../../api/errors";

export interface ApiMenusActions {
  create: () => void;
}

export function useApiMenus(
  patientId: string,
  actionsRef?: Ref<ApiMenusActions>,
) {
  const account = useSessionStore((state) => state.user?.id || "");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<{ id: string; revision?: number }>({
    id: "",
  });
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<ReportModel | null>(null);
  const [error, setError] = useState("");
  useImperativeHandle(
    actionsRef,
    () => ({
      create: () => {
        if (editing) return;
        setSelected({ id: "" });
        setEditing(true);
      },
    }),
    [editing],
  );
  const list = useQuery(menusQuery(account, patientId, page));
  const detail = useQuery(menuQuery(account, selected.id, selected.revision));
  const openPdf = () => {
    if (!detail.data) return;
    try {
      setPreview(buildSavedMenuReport(detail.data));
      setError("");
    } catch (error) {
      setError(error instanceof Error ? error.message : errorMessage(error));
    }
  };
  const onSaved = (saved: SavedMenu) => {
    setSelected({ id: saved.id, revision: saved.revision });
    setEditing(false);
    setNotice(
      `Menú guardado · Revisión ${saved.revision}. No se creó consulta ni cita.`,
    );
  };
  return {
    page,
    setPage,
    selected,
    setSelected,
    editing,
    setEditing,
    notice,
    list,
    detail,
    preview,
    error,
    openPdf,
    closePdf: () => setPreview(null),
    onSaved,
  };
}
