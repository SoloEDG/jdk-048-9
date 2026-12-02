import { useState } from "react";
import type { FiringResult } from "@/shared/types";
import { WorkCard } from "./WorkCard";
import { Flower2 } from "lucide-react";
export function GalleryPanel({
  works,
  onReuse,
  onRemove,
}: {
  works: FiringResult[];
  onReuse: (work: FiringResult) => void;
  onRemove: (id: string) => void;
}) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(works.length / 6));
  const currentPage = Math.min(page, pages - 1);
  const visibleWorks = works.slice(currentPage * 6, currentPage * 6 + 6);
  return (
    <section className="gallery">
      <header className="gallery-heading">
        <div>
          <span className="eyebrow">COLLECTION</span>
          <h2>每一次火，都不相同。</h2>
          <p>把烧成留下的意外，变成下一件作品的起点。</p>
        </div>
        <span>{works.length} / 24 件</span>
      </header>
      {works.length ? (
        <div className="work-grid">
          {visibleWorks.map((work) => (
            <WorkCard
              key={work.id}
              work={work}
              onReuse={() => onReuse(work)}
              onRemove={() => onRemove(work.id)}
            />
          ))}
        </div>
      ) : (
        <div className="gallery-empty">
          <Flower2 size={44} strokeWidth={1} />
          <h3>你的第一件作品，尚在泥中。</h3>
          <p>在烧成结束后收藏作品，它的器形、釉层和热程会一并留存。</p>
        </div>
      )}
      <div className="gallery-pagination">
        <button
          className="secondary"
          disabled={currentPage === 0}
          onClick={() => setPage(currentPage - 1)}
        >
          上一页
        </button>
        <span>
          {currentPage + 1} / {pages}
        </span>
        <button
          className="secondary"
          disabled={currentPage === pages - 1}
          onClick={() => setPage(currentPage + 1)}
        >
          下一页
        </button>
      </div>
    </section>
  );
}
