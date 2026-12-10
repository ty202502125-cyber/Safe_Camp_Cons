import { useEffect, useRef, useState } from "react";
import Folder from "../common/Folder.jsx";
import "./CertificateFolders.css";

const PHONE_QUERY = "(max-width: 640px)";

const isPhone = () =>
  typeof window !== "undefined" && window.matchMedia(PHONE_QUERY).matches;

export default function CertificateFolders({
  groups = [],
  activeKey,
  onSelect,
}) {
  const [openCategory, setOpenCategory] = useState(() => {
    const owner = groups.find((group) =>
      group.items.some((item) => item.key === activeKey),
    );
    return owner?.category ?? null;
  });
  const lastActive = useRef(activeKey);
  const [phone, setPhone] = useState(isPhone);

  useEffect(() => {
    const media = window.matchMedia(PHONE_QUERY);
    const sync = () => setPhone(media.matches);
    sync();
    media.addEventListener?.("change", sync);
    return () => media.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    if (!activeKey) {
      lastActive.current = null;
      return;
    }
    if (activeKey === lastActive.current) return;
    lastActive.current = activeKey;
    const owner = groups.find((group) =>
      group.items.some((item) => item.key === activeKey),
    );
    if (owner) setOpenCategory(owner.category);
  }, [activeKey, groups]);

  if (!groups.length) return null;

  return (
    <section
      className="cert-folders"
      aria-label="Certificates by activity category"
    >
      {groups.map((group) => {
        const isOpen = group.category === openCategory;
        return (
          <div className="cert-folder-cell" key={group.category}>
            <Folder
              label={group.category}
              color={group.tone || "#8b1a1a"}
              theme="light"
              variant="glass"
              frost={0.45}
              layout={phone ? "stack" : "spread"}
              openOn="click"
              draggable={false}
              open={isOpen}
              onOpenChange={(next) => {
                setOpenCategory(next ? group.category : null);
                if (next) {
                  const keep = group.items.find(
                    (item) => item.key === activeKey,
                  );
                  onSelect?.((keep || group.items[0]).key);
                } else if (
                  group.items.some((item) => item.key === activeKey)
                ) {
                  onSelect?.(null);
                }
              }}
              items={group.items.map((item) => ({
                title: item.label,
                description: `${item.heading}${
                  item.hours != null ? ` · ${item.hours} h` : ""
                }${item.key === activeKey ? " · Viewing" : ""}`,
              }))}
              onItemClick={(_item, index) =>
                onSelect(group.items[index].key)
              }
            />
          </div>
        );
      })}
    </section>
  );
}
