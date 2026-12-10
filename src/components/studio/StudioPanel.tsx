/**
 * The Studio's option panel: the tab strip (Initial, Interaction, Controls, Marker, More) and the
 * options of the selected tab. Studio() owns all state and passes it in as one StudioState object.
 * Plain module (no 'use client'): it renders inside the Studio island, never on its own.
 */
import { Chevron } from '@/components/site/Icons';
import { COLORS, CONTROLS, CUSTOM_SWATCH, GESTURES, START, STYLES, TABS, changedIn, hostOf, roundTo } from './config';
import { AllTag, Check, Corners, Range, Seg, Switch, Toggle, WebTag } from './atoms';
import type { StudioState } from './studioState';

/** Renders `<aside className="ml-studio__panel">` with the tabs and the current tab's options. */
export function StudioPanel({ state }: { state: StudioState }) {
  const {
    c,
    map,
    tab,
    setTab,
    onTabsKey,
    paneRef,
    resetTab,
    set,
    val,
    setCtl,
    styleMenu,
    setStyleMenu,
    styleMenuRef,
    current,
    customMode,
    custom,
    setCustom,
    pickStyle,
    styleDraft,
    setStyleDraft,
    styleErr,
    styleBusy,
    applyStyle,
    preset,
    goTo,
    nudge,
    playFlyIn,
    captureBounds,
    open,
    setOpen,
    dragId,
    setDragId,
    moveCtl,
    stepCtl,
  } = state;
  return (
    <aside className="ml-studio__panel" aria-label="Map options">
      <div className="ml-studio__tabs ml-segmented" role="tablist" aria-label="Option groups" onKeyDown={onTabsKey}>
        {TABS.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={tab === x.id}
            tabIndex={tab === x.id ? 0 : -1}
            data-tab={x.id}
            aria-controls="studio-pane"
            aria-label={x.id === 'more' ? 'More options' : undefined}
            title={x.id === 'more' ? 'More options' : undefined}
            data-changed={changedIn(c, x.id) || undefined}
            onClick={() => setTab(x.id)}
          >
            {x.label}
          </button>
        ))}
      </div>

      <div id="studio-pane" ref={paneRef} role="tabpanel" className="ml-studio__pane">
        {tab === 'init' && (
          <>
            <section className="ml-studio__sec">
              <h2 className="ml-studio__h">Style</h2>
              <div className="ml-studio__select" ref={styleMenuRef}>
                <button
                  type="button"
                  className="ml-studio__select-btn"
                  aria-haspopup="listbox"
                  aria-expanded={styleMenu}
                  aria-label={`Map style: ${current ? current.name : 'Custom URL'}`}
                  onClick={() => setStyleMenu((o) => !o)}
                >
                  <i style={{ background: current?.swatch ?? CUSTOM_SWATCH }} aria-hidden />
                  <span>
                    <strong>{current ? current.name : 'Custom style'}</strong>
                    <em>{current ? current.by : hostOf(c.style)}</em>
                  </span>
                  <Chevron size={14} />
                </button>
                {styleMenu && (
                  <ul
                    className="ml-studio__select-list"
                    role="listbox"
                    aria-label="Map style"
                    ref={(el) => el?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus()}
                    onKeyDown={(e) => {
                      const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="option"]')];
                      const i = items.indexOf(document.activeElement as HTMLElement);
                      const n =
                        e.key === 'ArrowDown'
                          ? i + 1
                          : e.key === 'ArrowUp'
                            ? i - 1
                            : e.key === 'Home'
                              ? 0
                              : e.key === 'End'
                                ? items.length - 1
                                : -2;
                      if (n === -2) return;
                      e.preventDefault();
                      items[Math.max(0, Math.min(items.length - 1, n))]?.focus();
                    }}
                  >
                    {STYLES.map((st) => (
                      <li
                        key={st.url}
                        role="option"
                        aria-selected={c.style === st.url}
                        tabIndex={0}
                        onClick={() => pickStyle(st.url)}
                        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), pickStyle(st.url))}
                      >
                        <i style={{ background: st.swatch }} aria-hidden />
                        <span>
                          <strong>{st.name}</strong>
                          <em>{st.by}</em>
                        </span>
                      </li>
                    ))}
                    <li
                      role="option"
                      aria-selected={customMode}
                      tabIndex={0}
                      onClick={() => {
                        setCustom(true);
                        setStyleMenu(false);
                      }}
                      onKeyDown={(e) =>
                        (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setCustom(true), setStyleMenu(false))
                      }
                    >
                      <i style={{ background: CUSTOM_SWATCH }} aria-hidden />
                      <span>
                        <strong>Custom URL…</strong>
                        <em>Paste your own style JSON</em>
                      </span>
                    </li>
                  </ul>
                )}
              </div>
              {customMode && (
                <label className="ml-studio__text">
                  <span className="ml-sr-only">Style URL</span>
                  <input
                    type="url"
                    value={styleDraft}
                    spellCheck={false}
                    autoFocus={custom && !current}
                    placeholder="https://…/style.json"
                    aria-invalid={!!styleErr}
                    onChange={(e) => setStyleDraft(e.target.value)}
                    onBlur={applyStyle}
                    onKeyDown={(e) => e.key === 'Enter' && applyStyle()}
                  />
                </label>
              )}
              <p className={`ml-studio__hint ${styleErr ? 'ml-studio__hint--err' : ''}`} aria-live="polite">
                {styleErr ||
                  (styleBusy
                    ? 'Checking style…'
                    : 'Any MapLibre style JSON URL. Press Enter to apply, and keep the provider’s attribution.')}
              </p>
            </section>
            <section className="ml-studio__sec">
              <h2 className="ml-studio__h">Start point</h2>
              <div className="ml-studio__chips">
                {START.map((s) => (
                  <button key={s.label} type="button" aria-pressed={preset === s.label} onClick={() => goTo(s.label, s.camera)}>
                    {s.label}
                  </button>
                ))}
              </div>
              <p className="ml-studio__hint">Or drag, zoom and tilt the map.</p>
            </section>
            <section className="ml-studio__sec">
              <h2 className="ml-studio__h">Camera</h2>
              <Range
                label="Zoom"
                value={c.camera.zoom}
                min={0}
                max={18}
                step={0.1}
                onChange={(v) => nudge('zoom', v)}
                fmt={(v) => v.toFixed(1)}
              />
              <Range
                label="Pitch"
                value={c.camera.pitch}
                min={0}
                max={85}
                step={1}
                onChange={(v) => nudge('pitch', v)}
                fmt={(v) => `${v}°`}
              />
              <Range
                label="Bearing"
                value={c.camera.bearing}
                min={-180}
                max={180}
                step={1}
                onChange={(v) => nudge('bearing', v)}
                fmt={(v) => `${v}°`}
              />
            </section>
            <section className="ml-studio__sec">
              <h2 className="ml-studio__h">Zoom range</h2>
              <Range
                label="Min"
                value={c.minZoom}
                min={0}
                max={Math.min(c.maxZoom, 12)}
                step={1}
                onChange={(v) => val('minZoom', v)}
              />
              <Range
                label="Max"
                value={c.maxZoom}
                min={Math.max(c.minZoom, 4)}
                max={22}
                step={1}
                onChange={(v) => val('maxZoom', v)}
              />
            </section>
            <section className="ml-studio__sec">
              <h2 className="ml-studio__h">
                Projection &amp; terrain <WebTag />
              </h2>
              <Toggle on={c.globe} onChange={(v) => val('globe', v)}>
                Globe projection
              </Toggle>
              <Toggle
                on={c.terrain}
                onChange={(v) => {
                  val('terrain', v);
                  if (v) goTo('Alps', START[4].camera);
                }}
                note="Alps demo"
              >
                3D terrain
              </Toggle>
              {c.terrain && (
                <Range
                  label="Height"
                  value={c.exaggeration}
                  min={0.5}
                  max={3}
                  step={0.1}
                  onChange={(v) => val('exaggeration', v)}
                  fmt={(v) => `${v.toFixed(1)}×`}
                />
              )}
              <Toggle on={c.renderWorldCopies} onChange={(v) => val('renderWorldCopies', v)}>
                Repeat the world
              </Toggle>
            </section>
          </>
        )}

        {tab === 'interaction' && (
          <>
            <section className="ml-studio__sec">
              <h2 className="ml-studio__h">Map</h2>
              <Toggle on={c.interactive} onChange={(v) => val('interactive', v)}>
                Interactive
              </Toggle>
              <p className="ml-studio__hint">
                {c.interactive
                  ? 'Turn off for a static map. This disables every gesture below.'
                  : 'A static map: no pan, zoom, rotate or tilt.'}
              </p>
            </section>
            <section className="ml-studio__sec" data-disabled={!c.interactive || undefined}>
              <h2 className="ml-studio__h">Gestures</h2>
              <div className="ml-studio__grid2">
                {GESTURES.map((g) => (
                  <Check
                    key={g.id}
                    on={c.interactive && c.gestures[g.id]}
                    disabled={!c.interactive}
                    onChange={(v) => set('gestures', { [g.id]: v })}
                  >
                    {g.label}
                  </Check>
                ))}
              </div>
              <Toggle
                on={c.interactive && c.gestures.keyboard}
                disabled={!c.interactive}
                onChange={(v) => set('gestures', { keyboard: v })}
                web
              >
                Keyboard navigation
              </Toggle>
              <Toggle
                on={c.interactive && c.cooperativeGestures}
                disabled={!c.interactive}
                onChange={(v) => val('cooperativeGestures', v)}
                web
              >
                Cooperative gestures
              </Toggle>
            </section>
            <section className="ml-studio__sec">
              <h2 className="ml-studio__h">
                Browser <WebTag />
              </h2>
              <Toggle on={c.hash} onChange={(v) => val('hash', v)}>
                Sync view to URL hash
              </Toggle>
            </section>
          </>
        )}

        {tab === 'controls' && (
          <section className="ml-studio__sec">
            <h2 className="ml-studio__h">Controls</h2>
            <p className="ml-studio__hint">Drag to reorder. Controls in the same corner stack in this order.</p>
            <ul className="ml-studio__ctls">
              {c.order
                .map((id) => CONTROLS.find((x) => x.id === id)!)
                .map((k) => {
                  const s = c.controls[k.id];
                  const hasOpts = ['navigation', 'geolocate', 'scale', 'attribution'].includes(k.id);
                  const expanded = hasOpts && open === k.id && s.on;
                  return (
                    <li
                      key={k.id}
                      data-on={s.on}
                      data-dragging={dragId === k.id || undefined}
                      onDragOver={(e) => {
                        if (!dragId || dragId === k.id) return;
                        e.preventDefault();
                        moveCtl(dragId, k.id);
                      }}
                      onDrop={(e) => e.preventDefault()}
                    >
                      <div className="ml-studio__ctl">
                        <button
                          type="button"
                          className="ml-studio__grip"
                          draggable
                          aria-label={`Reorder ${k.name} (use arrow keys)`}
                          title="Drag to reorder"
                          onDragStart={(e) => {
                            setDragId(k.id);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', k.id);
                            const row = (e.currentTarget as HTMLElement).closest('li');
                            if (row) e.dataTransfer.setDragImage(row, 16, 20);
                          }}
                          onDragEnd={() => setDragId(null)}
                          onKeyDown={(e) => {
                            if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
                            e.preventDefault();
                            stepCtl(k.id, e.key === 'ArrowUp' ? -1 : 1);
                            const el = e.currentTarget;
                            window.setTimeout(() => el.focus(), 0);
                          }}
                        >
                          <svg viewBox="0 0 10 16" width="10" height="16" fill="currentColor" aria-hidden>
                            {[3, 8, 13].map((y) => (
                              <g key={y}>
                                <circle cx="2.5" cy={y} r="1.3" />
                                <circle cx="7.5" cy={y} r="1.3" />
                              </g>
                            ))}
                          </svg>
                        </button>
                        <Switch on={s.on} onChange={(on) => setCtl(k.id, { on })} label={k.name} />
                        <button
                          type="button"
                          className="ml-studio__ctl-name"
                          aria-expanded={hasOpts ? expanded : undefined}
                          onClick={() => {
                            if (!s.on) setCtl(k.id, { on: true });
                            if (hasOpts) setOpen(expanded ? null : k.id);
                          }}
                        >
                          <strong>
                            {k.name}
                            {k.web ? <WebTag /> : <AllTag />}
                            {hasOpts && <i className="ml-studio__more" aria-hidden />}
                          </strong>
                          <span>{k.hint}</span>
                        </button>
                        <Corners
                          value={s.position}
                          onChange={(position) => setCtl(k.id, { position, on: true })}
                          label={k.name}
                        />
                      </div>
                      {expanded && (
                        <div className="ml-studio__opts">
                          {k.id === 'navigation' && (
                            <>
                              <Check on={c.nav.showCompass} onChange={(v) => set('nav', { showCompass: v })}>
                                Compass
                              </Check>
                              <Check on={c.nav.showZoom} onChange={(v) => set('nav', { showZoom: v })}>
                                Zoom buttons <WebTag />
                              </Check>
                              <Check on={c.nav.visualizePitch} onChange={(v) => set('nav', { visualizePitch: v })}>
                                Pitch on compass <WebTag />
                              </Check>
                            </>
                          )}
                          {k.id === 'geolocate' && (
                            <Check
                              on={c.geolocate.trackUserLocation}
                              onChange={(v) => set('geolocate', { trackUserLocation: v })}
                            >
                              Keep following
                            </Check>
                          )}
                          {k.id === 'scale' && (
                            <Seg
                              label="Scale unit"
                              value={c.scale.unit}
                              options={(['metric', 'imperial', 'nautical'] as const).map((u) => ({ v: u, label: u }))}
                              onChange={(unit) => set('scale', { unit })}
                            />
                          )}
                          {k.id === 'attribution' && (
                            <Check on={c.attribution.compact} onChange={(v) => set('attribution', { compact: v })}>
                              Compact ⓘ button <WebTag />
                            </Check>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
            </ul>
          </section>
        )}

        {tab === 'more' && (
          <>
            <section className="ml-studio__sec">
              <h2 className="ml-studio__h">Data layer</h2>
              <Toggle on={c.data.on} onChange={(on) => set('data', { on })}>
                Sample data: world cities
              </Toggle>
              {c.data.on ? (
                <>
                  <Seg
                    label="Layer type"
                    value={c.data.kind}
                    options={[
                      { v: 'circle', label: 'Circles' },
                      { v: 'heatmap', label: 'Heatmap' },
                    ]}
                    onChange={(kind) => set('data', { kind })}
                  />
                  {c.data.kind === 'circle' && (
                    <div className="ml-studio__swatches" role="radiogroup" aria-label="Circle colour">
                      {COLORS.map((col) => (
                        <button
                          key={col}
                          type="button"
                          role="radio"
                          aria-checked={c.data.color === col}
                          aria-label={col}
                          style={{ background: col }}
                          onClick={() => set('data', { color: col })}
                        />
                      ))}
                    </div>
                  )}
                  <Range
                    label="Radius"
                    value={c.data.radius}
                    min={3}
                    max={14}
                    step={1}
                    onChange={(v) => set('data', { radius: v })}
                    fmt={(v) => `${v}px`}
                  />
                  {c.data.kind === 'circle' && (
                    <Toggle on={c.data.sizeBy} onChange={(sizeBy) => set('data', { sizeBy })}>
                      Size by population
                    </Toggle>
                  )}
                  <p className="ml-studio__hint">
                    A GeoJSON source and a {c.data.kind} layer, styled from the data with an expression.
                  </p>
                </>
              ) : (
                <p className="ml-studio__hint">Add your own data on top of any style with a GeoJSON source and a layer.</p>
              )}
            </section>
            <section className="ml-studio__sec">
              <h2 className="ml-studio__h">Bounds</h2>
              <Toggle on={!!c.maxBounds} onChange={(v) => (v ? captureBounds() : val('maxBounds', null))}>
                Restrict to current view
              </Toggle>
              {c.maxBounds ? (
                <>
                  <p className="ml-studio__hint ml-studio__mono">
                    W {c.maxBounds[0][0]} · S {c.maxBounds[0][1]}
                    <br />E {c.maxBounds[1][0]} · N {c.maxBounds[1][1]}
                  </p>
                  <button
                    type="button"
                    className="ml-studio__link"
                    onClick={() => {
                      map?.setMaxBounds(null);
                      window.setTimeout(captureBounds, 0);
                    }}
                  >
                    Use current view instead
                  </button>
                </>
              ) : (
                <p className="ml-studio__hint">Frame an area, then switch this on. Visitors can’t pan outside it.</p>
              )}
            </section>
            <section className="ml-studio__sec">
              <h2 className="ml-studio__h">
                Globe <WebTag />
              </h2>
              <Toggle on={c.globe && c.sky} disabled={!c.globe} onChange={(v) => val('sky', v)}>
                Atmosphere and space
              </Toggle>
              {!c.globe && <p className="ml-studio__hint">Needs the globe projection (Initial tab).</p>}
            </section>
            <section className="ml-studio__sec">
              <h2 className="ml-studio__h">
                Animation <WebTag />
              </h2>
              <Toggle
                on={c.flyIn}
                onChange={(v) => {
                  val('flyIn', v);
                  if (v) playFlyIn();
                }}
              >
                Fly in on load
              </Toggle>
              {c.flyIn && (
                <button type="button" className="ml-studio__link" onClick={playFlyIn}>
                  ▶ Replay
                </button>
              )}
            </section>
            <section className="ml-studio__sec">
              <h2 className="ml-studio__h">
                Events <WebTag />
              </h2>
              <Toggle on={c.logClicks} onChange={(v) => val('logClicks', v)}>
                Log clicked coordinates
              </Toggle>
              <p className="ml-studio__hint">Adds a click handler you can build your own interactivity on.</p>
            </section>
          </>
        )}

        {tab === 'marker' && (
          <>
            <section className="ml-studio__sec">
              <h2 className="ml-studio__h">Marker</h2>
              <Toggle
                on={c.marker.on}
                onChange={(on) => {
                  const ctr = map?.getCenter();
                  set('marker', on ? { on, at: ctr ? [roundTo(ctr.lng, 4), roundTo(ctr.lat, 4)] : c.camera.center } : { on });
                }}
              >
                Show a marker
              </Toggle>
              <p className="ml-studio__hint">
                {c.marker.on
                  ? `Click the map to move it${c.marker.draggable ? ', or drag it' : ''}.`
                  : 'A pin with an optional popup. Marker and Popup on the web, annotations on native.'}
              </p>
            </section>
            {c.marker.on && (
              <>
                <section className="ml-studio__sec">
                  <h2 className="ml-studio__h">Appearance</h2>
                  <div className="ml-studio__swatches" role="radiogroup" aria-label="Marker colour">
                    {COLORS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        role="radio"
                        aria-checked={c.marker.color === col}
                        aria-label={col}
                        style={{ background: col }}
                        onClick={() => set('marker', { color: col })}
                      />
                    ))}
                  </div>
                  <Range
                    label="Size"
                    value={c.marker.scale}
                    min={0.5}
                    max={2}
                    step={0.05}
                    onChange={(v) => set('marker', { scale: v })}
                    fmt={(v) => `${v.toFixed(2)}×`}
                  />
                  <Range
                    label="Rotate"
                    value={c.marker.rotation}
                    min={-180}
                    max={180}
                    step={5}
                    onChange={(v) => set('marker', { rotation: v })}
                    fmt={(v) => `${v}°`}
                  />
                  <Range
                    label="Opacity"
                    value={c.marker.opacity}
                    min={0.2}
                    max={1}
                    step={0.05}
                    onChange={(v) => set('marker', { opacity: v })}
                    fmt={(v) => `${Math.round(v * 100)}%`}
                  />
                </section>
                <section className="ml-studio__sec">
                  <h2 className="ml-studio__h">Behaviour</h2>
                  <Toggle on={c.marker.alignMap} onChange={(alignMap) => set('marker', { alignMap })} web>
                    Lie flat on the map
                  </Toggle>
                  <Toggle on={c.marker.draggable} onChange={(draggable) => set('marker', { draggable })} web>
                    Draggable
                  </Toggle>
                </section>
                <section className="ml-studio__sec">
                  <h2 className="ml-studio__h">Popup</h2>
                  <label className="ml-studio__text">
                    <span>Title</span>
                    <input
                      type="text"
                      value={c.popup.title}
                      maxLength={60}
                      onChange={(e) => set('popup', { title: e.target.value })}
                      placeholder="Optional"
                    />
                  </label>
                  <label className="ml-studio__text">
                    <span>Text</span>
                    <input
                      type="text"
                      value={c.popup.text}
                      maxLength={120}
                      onChange={(e) => set('popup', { text: e.target.value })}
                      placeholder="Optional"
                    />
                  </label>
                  {c.popup.title.trim() || c.popup.text.trim() ? (
                    <>
                      <Toggle on={c.popup.openOnLoad} onChange={(openOnLoad) => set('popup', { openOnLoad })}>
                        Open on load
                      </Toggle>
                      <Toggle on={c.popup.closeButton} onChange={(closeButton) => set('popup', { closeButton })} web>
                        Close button
                      </Toggle>
                      <Toggle on={c.popup.closeOnClick} onChange={(closeOnClick) => set('popup', { closeOnClick })} web>
                        Close on map click
                      </Toggle>
                      <Range
                        label="Width"
                        value={c.popup.maxWidth}
                        min={160}
                        max={400}
                        step={10}
                        onChange={(v) => set('popup', { maxWidth: v })}
                        fmt={(v) => `${v}px`}
                      />
                      <div className="ml-studio__line">
                        <span>
                          Anchor <WebTag />
                        </span>
                      </div>
                      <Seg
                        label="Popup anchor"
                        value={c.popup.anchor}
                        options={(['auto', 'top', 'bottom', 'left', 'right'] as const).map((a) => ({ v: a, label: a }))}
                        onChange={(anchor) => set('popup', { anchor })}
                      />
                    </>
                  ) : (
                    <p className="ml-studio__hint">Add a title or text to attach a popup.</p>
                  )}
                </section>
              </>
            )}
          </>
        )}
        {changedIn(c, tab) && (
          <button type="button" className="ml-studio__link ml-studio__tabreset" onClick={() => resetTab(tab)}>
            Reset {tab === 'more' ? 'these options' : (TABS.find((x) => x.id === tab)?.label ?? '').toLowerCase()}
          </button>
        )}
      </div>
    </aside>
  );
}
