import { ArrowUpRight, Flame, Check, MousePointer2 } from "lucide-react";
import { FormPanel, VesselScene, formMetrics } from "@/features/form";
import { GlazePanel, layeredColor } from "@/features/glaze";
import { KilnPanel, curveSummary } from "@/features/kiln";
import { FiringPanel, ComparisonTray } from "@/features/firing";
import { GalleryPanel } from "@/features/gallery";
import { Navigation } from "./Navigation";
import { useStudio } from "./useStudio";
const headings = {
  form: "器形塑造",
  glaze: "釉料叠涂",
  kiln: "窑炉曲线",
  firing: "烧成模拟",
  gallery: "作品陈列",
};
export default function App() {
  const studio = useStudio();
  const { document, tab, progress, result, prediction } = studio;
  const recipe = document.recipe;
  const fired = tab === "firing" ? (result ?? studio.runningResult) : null;
  const shownRecipe = fired?.recipe ?? recipe;
  const metrics = formMetrics(shownRecipe.form);
  const summary = curveSummary(shownRecipe.segments);
  return (
    <div className="studio-shell">
      <Navigation
        tab={tab}
        onChange={studio.setTab}
        count={document.works.length}
      />
      <main>
        <header className="topbar">
          <span>
            我的工坊 <span className="crumb">/</span> {headings[tab]}
          </span>
          <div className="saved-state">
            <Check size={14} />
            {studio.savingError ? "保存待重试" : "已保存到此浏览器"}
          </div>
        </header>
        {studio.savingError && (
          <p role="alert" className="save-error">
            {studio.savingError}
          </p>
        )}
        {tab === "gallery" ? (
          <GalleryPanel
            works={document.works}
            onReuse={studio.reuse}
            onRemove={studio.remove}
          />
        ) : (
          <div className="workspace">
            <header className="workspace-heading">
              <div>
                <h1>{headings[tab]}</h1>
                <p>调整器形、釉层和热程，留住每次烧成的记录。</p>
              </div>
              <button
                className="secondary"
                onClick={() => studio.setTab("gallery")}
              >
                我的作品
                <ArrowUpRight size={16} />
              </button>
            </header>
            <div className="workbench">
              <section className="preview-column">
                <div className="preview-header">
                  <label className="recipe-name">
                    作品名
                    <input
                      aria-label="作品名"
                      maxLength={32}
                      value={recipe.name}
                      onChange={(e) =>
                        studio.changeRecipe({ ...recipe, name: e.target.value })
                      }
                    />
                  </label>
                  <span>
                    {studio.runningResult && tab === "firing"
                      ? "本炉预测"
                      : fired
                        ? "烧成实样"
                        : "施釉预览"}
                  </span>
                </div>
                <div className="stage">
                  <div className="stage-caption">
                    <span>
                      {shownRecipe.form.clay === "porcelain"
                        ? "PORCELAIN"
                        : "STONEWARE"}
                    </span>
                    <span>{fired ? "FIRED" : "IN THE MAKING"}</span>
                  </div>
                  <VesselScene
                    form={fired ? fired.recipe.form : recipe.form}
                    color={
                      fired
                        ? fired.color
                        : layeredColor(recipe.layers, recipe.form.clay)
                    }
                    shrinkage={fired ? fired.shrinkage : 0}
                    distortion={fired ? fired.distortion : 0}
                    cracking={fired ? fired.cracking : 0}
                    flow={fired ? fired.flow : 0}
                  />
                  <div className="stage-floor">
                    {fired ? "火的痕迹 · 本次烧成" : "指尖之外，形状正在发生。"}
                  </div>
                  <span className="orbit-hint">
                    <MousePointer2 size={12} />
                    拖动旋转 · 滚轮缩放
                  </span>
                </div>
                <div className="preview-specs">
                  <span>
                    器高
                    <strong>
                      {shownRecipe.form.height} <small>mm</small>
                    </strong>
                  </span>
                  <span>
                    最大外径
                    <strong>
                      {metrics.width.toFixed(0)} <small>mm</small>
                    </strong>
                  </span>
                  <span>
                    窑温
                    <strong>
                      {summary.peak} <small>°C</small>
                    </strong>
                  </span>
                  <span>
                    预计烧缩
                    <strong>
                      {((fired ?? prediction).shrinkage * 100).toFixed(1)}{" "}
                      <small>%</small>
                    </strong>
                  </span>
                </div>
                <ComparisonTray
                  document={document}
                  onPin={studio.pin}
                  onLoad={studio.load}
                  onDrop={studio.drop}
                />
              </section>
              {tab === "form" && (
                <FormPanel recipe={recipe} onChange={studio.changeRecipe} />
              )}
              {tab === "glaze" && (
                <GlazePanel recipe={recipe} onChange={studio.changeRecipe} />
              )}
              {tab === "kiln" && (
                <KilnPanel recipe={recipe} onChange={studio.changeRecipe} />
              )}
              {tab === "firing" && (
                <FiringPanel
                  recipe={studio.runningResult?.recipe ?? recipe}
                  prediction={studio.runningResult ?? prediction}
                  progress={progress}
                  result={result}
                  onStart={studio.start}
                  onCollect={studio.collect}
                  collected={Boolean(
                    result &&
                    document.works.some((work) => work.id === result.id),
                  )}
                />
              )}
            </div>
            <footer className="workspace-footer">
              <span>
                <span className="sage-dot" />
                本地工坊 · 随手改，随时留存
              </span>
              {tab !== "firing" && (
                <button
                  className="primary"
                  onClick={() => studio.setTab("firing")}
                >
                  <Flame size={16} />
                  准备入窑
                  <ArrowUpRight size={15} />
                </button>
              )}
            </footer>
          </div>
        )}
      </main>
    </div>
  );
}
