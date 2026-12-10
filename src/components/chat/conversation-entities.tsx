"use client";

import type { UIMessage } from "ai";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { collectConversationEntities } from "@/lib/export";
import type { EntitySummary } from "@/lib/types";

type ContactPatch = { email?: string | null; phone?: string | null };

/**
 * Every record found in the current conversation, so the export chips on any
 * result table download the whole set rather than just that table's batch.
 */
const ConversationEntitiesContext = createContext<EntitySummary[] | null>(null);

/**
 * Message history is frozen, so a contact revealed with the View button would
 * be missing from a download. The table reports it here and it is merged over
 * the records below.
 */
const EntityPatcherContext = createContext<
  ((id: string, patch: ContactPatch) => void) | null
>(null);

export function ConversationEntitiesProvider({
  messages,
  children,
}: {
  messages: UIMessage[];
  children: ReactNode;
}) {
  const [patches, setPatches] = useState<Record<string, ContactPatch>>({});

  const found = useMemo(
    () => collectConversationEntities(messages),
    [messages],
  );

  const entities = useMemo(
    () =>
      found.map((entity) => {
        const patch = patches[entity.id];
        if (!patch) return entity;
        return {
          ...entity,
          email: patch.email ?? entity.email,
          attributes: patch.phone
            ? { ...entity.attributes, phone: patch.phone }
            : entity.attributes,
        };
      }),
    [found, patches],
  );

  const patch = useCallback((id: string, next: ContactPatch) => {
    setPatches((current) => ({
      ...current,
      [id]: { ...current[id], ...next },
    }));
  }, []);

  return (
    <ConversationEntitiesContext.Provider value={entities}>
      <EntityPatcherContext.Provider value={patch}>
        {children}
      </EntityPatcherContext.Provider>
    </ConversationEntitiesContext.Provider>
  );
}

export function useConversationEntities(): EntitySummary[] | null {
  return useContext(ConversationEntitiesContext);
}

/** Null outside the provider; callers should treat that as "nothing to update". */
export function useEntityPatcher() {
  return useContext(EntityPatcherContext);
}
