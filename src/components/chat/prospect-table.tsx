"use client";

import { Fragment, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Link2,
  Loader2,
  Mail,
  MessageCircle,
} from "lucide-react";
import {
  useConversationEntities,
  useEntityPatcher,
} from "@/components/chat/conversation-entities";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  downloadEntities,
  exportable,
  screeningText,
  type ExportFormat,
} from "@/lib/export";
import type { ContactView, EntitySummary } from "@/lib/types";

const PHONE_KEYS = ["phone", "mobile", "whatsapp", "phoneNumber", "phone_number", "contactNumber"];

/** Finds a phone number in the open attributes bag, if the record has one. */
function findPhone(entity: EntitySummary): string | null {
  const attrs = entity.attributes ?? {};
  for (const key of Object.keys(attrs)) {
    if (!PHONE_KEYS.some((k) => k.toLowerCase() === key.toLowerCase())) continue;
    const raw = formatValue(attrs[key]);
    if (raw.replace(/\D/g, "").length >= 7) return raw;
  }
  return null;
}

const EMAIL_RE = /[^\s<>,;()]+@[^\s<>,;()]+\.[^\s<>,;()]+/;

function isEmailKey(key: string): boolean {
  return key.toLowerCase().includes("email");
}

/** The email column, or an email the model put in the attributes bag instead. */
function findEmail(entity: EntitySummary): string | null {
  if (entity.email) return entity.email;
  for (const [key, value] of Object.entries(entity.attributes ?? {})) {
    if (!isEmailKey(key)) continue;
    const match = formatValue(value).match(EMAIL_RE);
    if (match) return match[0];
  }
  return null;
}

/** wa.me wants digits only, with the country code and no leading zeros. */
function whatsappUrl(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "").replace(/^0+/, "")}`;
}

/**
 * Picks the most informative attribute keys across the result set. The entity
 * shape is intentionally open, so the columns are derived from the data rather
 * than hard-coded to any one domain.
 */
function deriveColumns(entities: EntitySummary[], max = 3): string[] {
  const counts = new Map<string, number>();
  for (const entity of entities) {
    for (const [key, value] of Object.entries(entity.attributes ?? {})) {
      if (value === null || value === undefined || value === "") continue;
      if (PHONE_KEYS.some((k) => k.toLowerCase() === key.toLowerCase())) continue;
      if (isEmailKey(key)) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([key]) => key);
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function humanize(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/^\w/, (char) => char.toUpperCase());
}

/**
 * Downloads every record found in the conversation, not just this table's
 * batch, so a search saved in several batches still exports as one file. Falls
 * back to this table's rows if rendered outside the conversation provider.
 */
function ExportChips({ fallback }: { fallback: EntitySummary[] }) {
  const all = useConversationEntities();
  const entities = exportable(all && all.length > 0 ? all : fallback);
  const [pending, setPending] = useState<ExportFormat | null>(null);
  const [failed, setFailed] = useState(false);

  async function run(format: ExportFormat) {
    setPending(format);
    setFailed(false);
    try {
      await downloadEntities(entities, format);
    } catch (error) {
      console.error("Export failed", error);
      setFailed(true);
    } finally {
      setPending(null);
    }
  }

  const chips: { format: ExportFormat; label: string; icon: typeof FileText }[] = [
    { format: "xlsx", label: "Excel", icon: FileSpreadsheet },
    { format: "csv", label: "CSV", icon: FileText },
  ];

  return (
    <div className="flex items-center gap-1.5">
      {failed && (
        <span className="text-destructive text-xs">Export failed</span>
      )}
      <span className="text-muted-foreground hidden text-xs sm:inline">
        Export {entities.length}:
      </span>
      {chips.map(({ format, label, icon: Icon }) => (
        <button
          key={format}
          type="button"
          onClick={() => run(format)}
          disabled={pending !== null}
          title={`Download all ${entities.length} results as ${label}`}
          className="hover:bg-muted inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors disabled:opacity-50"
        >
          {pending === format ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <Icon className="size-3" />
          )}
          {label}
        </button>
      ))}
    </div>
  );
}

/** Per-row state of the View button. Lives only as long as the table is mounted. */
type RowContact = {
  status: "loading" | "ok" | "pending" | "error";
  open: boolean;
  contact?: ContactView;
  cached?: boolean;
  email?: string | null;
  phone?: string | null;
  message?: string;
};

/** A lookup needs a person we can identify. Organisations have no person lookup. */
function canView(entity: EntitySummary): boolean {
  if (entity.type === "organisation") return false;
  return (
    typeof entity.attributes?.rocketreachId === "string" ||
    !!entity.linkedinUrl ||
    (!!entity.name && !!entity.organization)
  );
}

function ContactPanel({ row }: { row: RowContact }) {
  const contact = row.contact;
  if (!contact) return null;
  const nothing = contact.emails.length === 0 && contact.phones.length === 0;

  return (
    <div className="bg-muted/40 grid gap-3 rounded-lg border px-4 py-3 text-xs sm:grid-cols-3">
      <div>
        <p className="text-muted-foreground mb-1 font-medium">Emails</p>
        {contact.emails.length === 0 ? (
          <p className="text-muted-foreground">None found</p>
        ) : (
          <ul className="space-y-1">
            {contact.emails.map((e) => (
              <li key={e.email} className="flex flex-wrap items-center gap-1.5">
                <a
                  href={`mailto:${e.email}`}
                  className="underline-offset-2 hover:underline"
                >
                  {e.email}
                </a>
                {e.type && <Badge variant="secondary">{e.type}</Badge>}
                {e.validity && (
                  <span className="text-muted-foreground">{e.validity}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <p className="text-muted-foreground mb-1 font-medium">Phones</p>
        {contact.phones.length === 0 ? (
          <p className="text-muted-foreground">None found</p>
        ) : (
          <ul className="space-y-1">
            {contact.phones.map((p) => (
              <li key={p.number} className="flex flex-wrap items-center gap-1.5">
                {p.number.trim().startsWith("+") ? (
                  <a
                    href={whatsappUrl(p.number)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 underline-offset-2 hover:underline"
                    title={`WhatsApp ${p.number}`}
                  >
                    <MessageCircle className="size-3.5 text-green-600" />
                    {p.number}
                  </a>
                ) : (
                  <span>{p.number}</span>
                )}
                {p.type && <Badge variant="secondary">{p.type}</Badge>}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <p className="text-muted-foreground mb-1 font-medium">Profile</p>
        <ul className="space-y-0.5">
          {contact.title && <li>{contact.title}</li>}
          {contact.employer && <li>{contact.employer}</li>}
          {contact.location && <li>{contact.location}</li>}
          {contact.education.map((e, i) => (
            <li key={i} className="text-muted-foreground">
              {[e.degree, e.major, e.school, [e.start, e.end].filter(Boolean).join("–")]
                .filter(Boolean)
                .join(", ")}
            </li>
          ))}
        </ul>
      </div>
      <p className="text-muted-foreground sm:col-span-3">
        {nothing
          ? "RocketReach has no contact details for this person. "
          : ""}
        {row.cached
          ? "Saved earlier, no credit used."
          : "Looked up just now and saved."}
      </p>
    </div>
  );
}

// Rows shown per page in the chat preview. Export ignores this and always
// downloads everything.
const PAGE_SIZE = 10;

export function ProspectTable({
  entities,
  removed = 0,
}: {
  entities: EntitySummary[];
  /** Results dropped because they contradicted the search criteria. */
  removed?: number;
}) {
  const [page, setPage] = useState(0);
  const [contacts, setContacts] = useState<Record<string, RowContact>>({});
  const patchEntity = useEntityPatcher();
  // A later lookup can confirm or rule out a record shown here.
  const latest = new Map(
    (useConversationEntities() ?? []).map((e) => [e.id, e.screening]),
  );

  function setRow(id: string, next: RowContact) {
    setContacts((current) => ({ ...current, [id]: next }));
  }

  /**
   * First click looks the person up on RocketReach and saves the result; the
   * server answers every later click from the database. Locally, a row whose
   * details are already loaded just toggles open.
   */
  async function viewContact(entity: EntitySummary) {
    const existing = contacts[entity.id];
    if (existing?.status === "loading") return;
    if (existing?.contact) {
      setRow(entity.id, { ...existing, open: !existing.open });
      return;
    }

    setRow(entity.id, { status: "loading", open: false });
    try {
      const res = await fetch(`/api/entities/${entity.id}/contact`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 202) {
        setRow(entity.id, {
          status: "pending",
          open: false,
          message: data.error ?? "Still processing. Try again shortly.",
        });
        return;
      }
      if (!res.ok || data.status !== "ok") {
        setRow(entity.id, {
          status: "error",
          open: false,
          message: data.error ?? "Could not load contact details.",
        });
        return;
      }
      setRow(entity.id, {
        status: "ok",
        open: true,
        contact: data.contact,
        cached: data.cached,
        email: data.email,
        phone: data.phone,
      });
      patchEntity?.(entity.id, { email: data.email, phone: data.phone });
    } catch {
      setRow(entity.id, {
        status: "error",
        open: false,
        message: "Could not reach the server.",
      });
    }
  }

  if (entities.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Nothing matched.
        {removed > 0 && ` ${removed} removed for not matching your criteria.`}
      </p>
    );
  }

  // Derived from the full set, not the current page, so columns stay put while paging.
  const columns = deriveColumns(entities);
  const screened = entities.some((e) => e.screening);

  const pageCount = Math.ceil(entities.length / PAGE_SIZE);
  // Clamped in case the result set shrinks under a page the user was on.
  const current = Math.min(page, pageCount - 1);
  const start = current * PAGE_SIZE;
  const visible = entities.slice(start, start + PAGE_SIZE);

  return (
    <div className="bg-card w-full rounded-xl border text-sm shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
        <p className="font-medium">
          {entities.length} {entities.length === 1 ? "record" : "records"}
          {removed > 0 && (
            <span className="text-muted-foreground ml-2 text-xs font-normal">
              {removed} removed for not matching
            </span>
          )}
        </p>
        <ExportChips fallback={entities} />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] border-collapse">
          <thead>
            <tr className="text-muted-foreground text-left text-xs">
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Organisation</th>
              {columns.map((column) => (
                <th key={column} className="px-4 py-2 font-medium">
                  {humanize(column)}
                </th>
              ))}
              {screened && (
                <th className="px-4 py-2 font-medium">Verification</th>
              )}
              <th className="px-4 py-2 font-medium">LinkedIn</th>
              <th className="px-4 py-2 font-medium">Contact Info</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((entity) => {
              const row = contacts[entity.id];
              const phone = row?.phone ?? findPhone(entity);
              const email = row?.email ?? findEmail(entity);
              const viewable = canView(entity);
              const screening = latest.get(entity.id) ?? entity.screening;
              return (
              <Fragment key={entity.id}>
              <tr className="border-t align-top">
                <td className="px-4 py-2.5">
                  <span className="font-medium">{entity.name}</span>
                  {entity.contacted && (
                    <Badge variant="secondary" className="ml-2 gap-1">
                      <CheckCircle2 className="size-3" />
                      contacted
                    </Badge>
                  )}
                  {entity.sourceUrl && (
                    <a
                      href={entity.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-muted-foreground hover:text-foreground mt-0.5 block truncate text-xs underline-offset-2 hover:underline"
                    >
                      source
                    </a>
                  )}
                </td>
                <td className="text-muted-foreground px-4 py-2.5">
                  {entity.organization ?? "—"}
                </td>
                {columns.map((column) => (
                  <td
                    key={column}
                    className="text-muted-foreground max-w-[16rem] px-4 py-2.5"
                  >
                    {formatValue(entity.attributes?.[column]) || "—"}
                  </td>
                ))}
                {screened && (
                  <td
                    className={`max-w-[16rem] px-4 py-2.5 text-xs ${
                      screening?.status === "rejected"
                        ? "text-destructive"
                        : "text-muted-foreground"
                    }`}
                  >
                    {screeningText({ ...entity, screening }) || "—"}
                  </td>
                )}
                <td className="px-4 py-2.5">
                  {entity.linkedinUrl ? (
                    <a
                      href={entity.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs underline-offset-2 hover:underline"
                    >
                      <Link2 className="size-3.5" />
                      profile
                    </a>
                  ) : (
                    <span className="text-muted-foreground text-xs">—</span>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex flex-col items-start gap-1.5">
                    {email ? (
                      <a
                        href={`mailto:${email}`}
                        className="hover:bg-muted inline-flex max-w-[16rem] items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs"
                        title={`Email ${email}`}
                      >
                        <Mail className="size-3.5 shrink-0" />
                        <span className="truncate">{email}</span>
                      </a>
                    ) : null}
                    {phone ? (
                      <a
                        href={whatsappUrl(phone)}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:bg-muted inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs"
                        title={`WhatsApp ${phone}`}
                      >
                        <MessageCircle className="size-3.5 shrink-0 text-green-600" />
                        <span>{phone}</span>
                      </a>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => viewContact(entity)}
                      disabled={!viewable || row?.status === "loading"}
                      title={
                        viewable
                          ? "Show contact details (first view uses 1 RocketReach lookup credit)"
                          : "Contact lookup needs a person we can identify"
                      }
                      className="hover:bg-muted inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors disabled:opacity-50"
                    >
                      {row?.status === "loading" ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : row?.open ? (
                        <EyeOff className="size-3" />
                      ) : (
                        <Eye className="size-3" />
                      )}
                      {row?.open ? "Hide" : "View"}
                    </button>
                    {(row?.status === "error" || row?.status === "pending") && (
                      <span
                        className={`max-w-[14rem] text-xs ${
                          row.status === "error"
                            ? "text-destructive"
                            : "text-muted-foreground"
                        }`}
                      >
                        {row.message}
                      </span>
                    )}
                  </div>
                </td>
              </tr>
              {row?.open && row.contact && (
                <tr>
                  <td colSpan={4 + columns.length + (screened ? 1 : 0)} className="px-4 pb-3">
                    <ContactPanel row={row} />
                  </td>
                </tr>
              )}
              </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {pageCount > 1 && (
        <div className="flex items-center justify-between gap-2 border-t px-4 py-2">
          <p className="text-muted-foreground text-xs">
            {start + 1}-{start + visible.length} of {entities.length}
          </p>
          <div className="flex items-center gap-1">
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={() => setPage(current - 1)}
              disabled={current === 0}
              aria-label="Previous page"
            >
              <ChevronLeft className="size-4" />
            </Button>
            {Array.from({ length: pageCount }, (_, index) => (
              <Button
                key={index}
                size="icon-sm"
                variant={index === current ? "secondary" : "ghost"}
                onClick={() => setPage(index)}
                aria-label={`Page ${index + 1}`}
                aria-current={index === current ? "page" : undefined}
                className="text-xs"
              >
                {index + 1}
              </Button>
            ))}
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={() => setPage(current + 1)}
              disabled={current === pageCount - 1}
              aria-label="Next page"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
