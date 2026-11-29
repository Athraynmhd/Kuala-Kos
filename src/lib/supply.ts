import type { components } from "@/types/api";

type S = components["schemas"];
export type OwnerApplication = S["OwnerApplication"];
export type OwnerSummary = S["OwnerSummary"];
export type OwnerDetail = S["OwnerDetail"];
export type OwnerRoom = S["OwnerRoom"];
export type PropertyInput = S["PropertyInput"];
export type RoomInput = S["RoomInput"];
export type ReviewItem = S["ReviewItem"];
export type AdminReport = S["AdminReport"];
export type AdminOwnerApplication = S["AdminOwnerApplication"];
export type AuditEntry = S["AuditEntry"];
export type PropertyStatus = S["PropertyStatus"];

export const statusLabels: Record<PropertyStatus, string> = {
    draft: "Draf",
    submitted: "Sedang diperiksa",
    needs_revision: "Perlu perbaikan",
    published: "Tayang",
    suspended: "Ditangguhkan",
    archived: "Diarsipkan",
};

export const photoCategories = [
    ["front", "Depan bangunan"],
    ["room", "Kamar"],
    ["bathroom", "Kamar mandi"],
    ["shared", "Area bersama"],
    ["other", "Lainnya"],
] as const;

export const reportReasonLabels: Record<string, string> = {
    data_tidak_sesuai: "Data tidak sesuai",
    sudah_penuh: "Kamar sudah penuh",
    penipuan: "Dugaan penipuan",
    lainnya: "Lainnya",
};

export const isStaff = (roles: string[]) => roles.includes("admin") || roles.includes("superadmin");

export const errorStyle = { color: "#b42318" } as const;
