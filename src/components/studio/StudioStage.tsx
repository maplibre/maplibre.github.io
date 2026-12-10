/**
 * The Studio's preview half: the toolbar (device picker, undo/redo, search, templates, share, reset,
 * "Get code") and the device frame holding the live map. Studio() owns all state and passes it in as
 * one StudioState object. Plain module (no 'use client'): it renders inside the Studio island.
 */
import { MapFrame } from '@/components/maps/MapFrame';
import { Chevron, CodeIcon, Redo, Search, Undo } from '@/components/site/Icons';
import { track } from '@/lib/analytics';
import { TEMPLATES } from './templates';
import { DEVICES, DeviceChrome } from './devices';
import type { StudioState } from './studioState';

/** Renders `<section className="ml-studio__stage-wrap">`: the toolbar and the framed live preview. */
export function StudioStage({ state }: { state: StudioState }) {
  const {
    c,
    history,
    device,
    pickDevice,
    form,
    pickForm,
    landscape,
    setLandscape,
    frame,
    target,
    moreMenu,
    setMoreMenu,
    moreRef,
    tplMenu,
    setTplMenu,
    tplRef,
    applyTemplate,
    setPalette,
    shared,
    share,
    reset,
    codeOpen,
    setCodeOpen,
    hash,
    screen,
    container,
    status,
    load,
    styleBusy,
    restyling,
    clickLog,
  } = state;
  return (
    <section className="ml-studio__stage-wrap" aria-label="Preview">
      <div className="ml-studio__bar">
        <div className="ml-studio__devices" role="radiogroup" aria-label="Preview device">
          {DEVICES.map((d) => (
            <button
              key={d.id}
              type="button"
              role="radio"
              aria-checked={device === d.id}
              aria-label={d.label}
              title={d.label}
              onClick={() => pickDevice(d)}
            >
              <span className="ml-studio__dicon" aria-hidden>
                {d.icon}
              </span>
              <span className="ml-studio__dlabel">{d.label}</span>
            </button>
          ))}
        </div>
        <div className="ml-studio__actions">
          {/* Phones: secondary actions collapse into this menu */}
          <div className="ml-studio__overflow" ref={moreRef}>
            <button
              type="button"
              className="ml-studio__icon"
              aria-label="More actions"
              aria-haspopup="menu"
              aria-expanded={moreMenu}
              onClick={() => setMoreMenu((o) => !o)}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
                <circle cx="5" cy="12" r="1.8" />
                <circle cx="12" cy="12" r="1.8" />
                <circle cx="19" cy="12" r="1.8" />
              </svg>
            </button>
            {moreMenu && (
              <ul className="ml-studio__tpl-list ml-studio__more-list" role="menu" aria-label="More actions">
                {[
                  { label: 'Undo', run: history.undo, disabled: !history.canUndo },
                  { label: 'Redo', run: history.redo, disabled: !history.canRedo },
                  { label: 'Search options', run: () => setPalette(true) },
                  { label: shared ? 'Link copied' : 'Copy share link', run: share },
                  { label: 'Reset', run: reset },
                ].map((it) => (
                  <li key={it.label} role="none">
                    <button
                      type="button"
                      role="menuitem"
                      disabled={it.disabled}
                      onClick={() => {
                        setMoreMenu(false);
                        it.run();
                      }}
                    >
                      <strong>{it.label}</strong>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            className="ml-studio__icon ml-studio__secondary"
            onClick={history.undo}
            disabled={!history.canUndo}
            aria-label="Undo"
            title="Undo (⌘Z)"
          >
            <Undo size={16} />
          </button>
          <button
            type="button"
            className="ml-studio__icon ml-studio__secondary"
            onClick={history.redo}
            disabled={!history.canRedo}
            aria-label="Redo"
            title="Redo (⇧⌘Z)"
          >
            <Redo size={16} />
          </button>
          <button
            type="button"
            className="ml-studio__ghost ml-studio__searchbtn ml-studio__secondary"
            onClick={() => setPalette(true)}
            aria-label="Search options"
            title="Search options (⌘K)"
          >
            <Search size={15} /> <kbd>⌘K</kbd>
          </button>
          <div className="ml-studio__tpl" ref={tplRef}>
            <button
              type="button"
              className="ml-studio__ghost"
              aria-haspopup="menu"
              aria-expanded={tplMenu}
              onClick={() => setTplMenu((o) => !o)}
            >
              Templates <Chevron size={12} />
            </button>
            {tplMenu && (
              <ul className="ml-studio__tpl-list" role="menu" aria-label="Starter templates">
                {TEMPLATES.map((tp) => (
                  <li key={tp.id} role="none">
                    <button type="button" role="menuitem" onClick={() => applyTemplate(tp.id)}>
                      <strong>{tp.name}</strong>
                      <em>{tp.blurb}</em>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            className="ml-studio__ghost ml-studio__secondary"
            onClick={share}
            title="Copy a link to this setup"
          >
            {shared ? 'Link copied' : 'Share'}
          </button>
          <button type="button" className="ml-studio__ghost ml-studio__secondary" onClick={reset}>
            Reset
          </button>
          <button
            type="button"
            className="ml-studio__primary"
            aria-expanded={codeOpen}
            aria-controls="studio-code"
            onClick={() =>
              setCodeOpen((o) => {
                if (!o) track('studio:get-code-opened', { target });
                return !o;
              })
            }
          >
            <CodeIcon size={16} /> {codeOpen ? 'Hide code' : 'Get code'}
          </button>
        </div>
      </div>
      <div className="ml-studio__stage" data-device={frame}>
        {DEVICES.find((d) => d.id === device)?.forms && (
          <div className="ml-studio__canvasbar" role="group" aria-label="Device size and orientation">
            <div className="ml-studio__formseg" role="radiogroup" aria-label="Size">
              {(['phone', 'tablet'] as const).map((f, i) => (
                <button key={f} type="button" role="radio" aria-checked={form === f} onClick={() => pickForm(f)}>
                  {DEVICES.find((d) => d.id === device)!.forms![i]}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="ml-studio__rotate"
              aria-label={landscape ? 'Rotate to portrait' : 'Rotate to landscape'}
              title="Rotate"
              aria-pressed={landscape}
              onClick={() => setLandscape((l) => !l)}
            >
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <rect x="7" y="3" width="10" height="16" rx="2" transform="rotate(-25 12 11)" />
                <path d="M3 13a9 9 0 0 0 7 8l-1.5-2.5M21 11a9 9 0 0 0-7-8l1.5 2.5" />
              </svg>
            </button>
          </div>
        )}
        <DeviceChrome
          device={frame}
          landscape={landscape}
          url={<>your-site.com/{c.hash && <b className="ml-sdev__hash">{hash}</b>}</>}
        >
          <div ref={screen} className="ml-studio__screen">
            <MapFrame
              ref={container}
              status={status}
              load={load}
              busy={styleBusy ? 'Checking style' : restyling}
              className="ml-studio__map"
              label={`Live preview in a ${frame} frame${landscape ? ', landscape' : ''}`}
            />
            {clickLog && (
              <p className="ml-studio__toast" role="status">
                {clickLog}
              </p>
            )}
          </div>
        </DeviceChrome>
      </div>
    </section>
  );
}
