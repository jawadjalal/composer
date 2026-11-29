const DERIVED_LIGHT = `--captain-accent-ink:color-mix(in srgb,var(--captain-accent) 84%,#000);--captain-accent-tint:color-mix(in srgb,var(--captain-accent) 12%,transparent);--captain-sink:rgba(17,18,20,calc(.018 + .03 * var(--captain-depth)));--captain-sink-shadow:inset 0 1px 2px rgba(17,18,20,calc(.11 * var(--captain-depth))),0 1px 0 rgba(255,255,255,calc(.95 * var(--captain-depth)));`;
const DERIVED_DARK = `--captain-accent-ink:color-mix(in srgb,var(--captain-accent) 42%,#fff);--captain-accent-tint:color-mix(in srgb,var(--captain-accent) 24%,transparent);--captain-sink:rgba(0,0,0,calc(.10 + .22 * var(--captain-depth)));--captain-sink-shadow:inset 0 1px 2px rgba(0,0,0,calc(.55 * var(--captain-depth))),0 1px 0 rgba(255,255,255,calc(.07 * var(--captain-depth)));--captain-transcript-code-k:#B4A1FF;--captain-transcript-code-s:#6FD29B;--captain-transcript-code-n:#F0A868;--captain-transcript-code-t:#8EA8FF;--captain-transcript-code-f:#5FCFD8;--captain-transcript-code-p:#DC9AEB;--captain-transcript-add:color-mix(in srgb,var(--captain-success) 13%,transparent);--captain-transcript-del:color-mix(in srgb,var(--captain-danger) 13%,transparent);`;

export const CSS = `
.ct{
--captain-radius-inner:max(3px,calc(var(--captain-radius) - 4px));--captain-radius-chip:max(2px,calc(var(--captain-radius) - 7px));--captain-radius-menu:max(4px,calc(var(--captain-radius) - 1px));--captain-blur:calc(var(--captain-glass) * 24px);${DERIVED_LIGHT}
--captain-transcript-width:760px;--captain-transcript-gutter:calc(var(--captain-space-6) + var(--captain-space-3));
--captain-transcript-term:#141414;--captain-transcript-term-ink:#D6D6D3;--captain-transcript-term-ink-2:#9D9D9A;--captain-transcript-term-ink-3:#8F8F8B;
--captain-transcript-add:color-mix(in srgb,var(--captain-success) 9%,transparent);--captain-transcript-del:color-mix(in srgb,var(--captain-danger) 8%,transparent);
--captain-transcript-code-k:#6B4BD6;--captain-transcript-code-s:#1A7A43;--captain-transcript-code-n:#A8430A;--captain-transcript-code-t:#2A50E8;--captain-transcript-code-f:#0E6E78;--captain-transcript-code-p:#8A4B9E;
--ct-cell:var(--captain-space-6);
position:relative;height:100%;min-height:0;box-sizing:border-box;background:var(--captain-ground);color:var(--captain-ink);
font:var(--captain-weight) var(--captain-text-md)/1.45 var(--captain-font);letter-spacing:-.006em;-webkit-font-smoothing:antialiased;font-feature-settings:'tnum'}
:is(.dark,[data-theme=dark]) .ct,.ct:is(.dark,[data-theme=dark]){${DERIVED_DARK}}
@media (prefers-color-scheme:dark){[data-theme=system] .ct,.ct[data-theme=system]{${DERIVED_DARK}}}
.ct:is(.light,[data-theme=light]){${DERIVED_LIGHT}--captain-transcript-code-k:#6B4BD6;--captain-transcript-code-s:#1A7A43;--captain-transcript-code-n:#A8430A;--captain-transcript-code-t:#2A50E8;--captain-transcript-code-f:#0E6E78;--captain-transcript-code-p:#8A4B9E;--captain-transcript-add:color-mix(in srgb,var(--captain-success) 9%,transparent);--captain-transcript-del:color-mix(in srgb,var(--captain-danger) 8%,transparent)}
:where(.ct) *,:where(.ct) *::before,:where(.ct) *::after{box-sizing:border-box}
:where(.ct) :where(button,input){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;outline:none;text-align:start;cursor:pointer;-webkit-tap-highlight-color:transparent}
:where(.ct) :where(p,pre,ul,ol){margin:0;padding:0;list-style:none}
:where(.ct) svg{flex:none;fill:currentColor}
.ct code,.ct pre,.ct kbd{font-family:var(--captain-font-mono);font-size:var(--captain-text-xs);line-height:20px;letter-spacing:0;font-variant-ligatures:none}
.ct kbd{color:var(--captain-ink-3)}
.ct b{font-weight:var(--captain-weight-strong)}
.ct-dim{color:var(--captain-ink-3)}.ct-acc{color:var(--captain-accent-ink)}
.ct-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.ct :focus-visible{outline:none}
.ct-sc{position:absolute;inset:0;overflow-y:auto;overflow-anchor:none;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--captain-rim) transparent}
.ct-in{max-width:var(--captain-transcript-width);margin-inline:auto;padding-inline:var(--captain-space-5)}
.ct-rows{display:flow-root}
.ct-row{padding-block:var(--captain-space-3);contain:layout style}
.ct-empty{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:var(--captain-space-4);color:var(--captain-ink-3)}
.ct-skim{display:flex;flex-direction:column;gap:var(--captain-space-3);padding-top:var(--captain-space-5);overflow:hidden}
.ct-skim i{display:block;height:var(--captain-space-3);border-radius:var(--captain-radius-chip);background:var(--captain-sink);width:60%}.ct-skim i:nth-child(2){width:84%}.ct-skim i:nth-child(3){width:40%}

/* your turn: a sunken well at the end of the line */
.ct-you{display:flex;flex-direction:column;align-items:flex-end;gap:var(--captain-space-1);padding-inline-start:15%}
.ct-you-b{padding:var(--captain-space-2) var(--captain-space-3);border-radius:calc(var(--captain-radius) - 2px);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow);max-width:100%;overflow-wrap:anywhere}
.ct-you-n{color:var(--captain-ink-3);font-size:var(--captain-text-xs);line-height:16px}

/* the Captain's turn */
.ct-th{display:flex;align-items:center;gap:var(--captain-space-3);height:var(--captain-space-6);margin-bottom:var(--captain-space-3)}
.ct-th .n{font-weight:var(--captain-weight-strong)}
.ct-th .w{display:inline-flex;align-items:center;gap:var(--captain-space-2);color:var(--captain-ink-2)}
.ct-th .w .ct-num{color:var(--captain-ink-3)}
.ct-cap{display:grid;place-items:center;width:var(--captain-space-6);height:var(--captain-space-6);color:var(--captain-type-captain)}
.ct-tb{display:flex;flex-direction:column;gap:var(--captain-space-4);padding-inline-start:var(--captain-transcript-gutter)}
.ct-mk .p1{opacity:0}
.ct-mk.work .p0{animation:ct-d0 calc(var(--captain-duration-slow) * 1.6) steps(1) infinite}.ct-mk.work .p1{animation:ct-d1 calc(var(--captain-duration-slow) * 1.6) steps(1) infinite}
@keyframes ct-d0{50%{opacity:0}}@keyframes ct-d1{0%{opacity:0}50%{opacity:1}}
.ct-ev{display:flex;align-items:center;justify-content:center;gap:var(--captain-space-2);color:var(--captain-ink-3);font-size:var(--captain-text-xs);line-height:16px;padding-block:var(--captain-space-1)}
.ct-turn .ct-ev{margin-top:var(--captain-space-4);padding-inline-start:var(--captain-transcript-gutter)}
.ct-ev.bad{color:var(--captain-danger)}
.ct-sg[data-s=waiting]{color:var(--captain-accent-ink)}

/* prose */
.ct-prose p+p{margin-top:var(--captain-space-3)}
.ct-prose,.ct-think-t,.ct-you-b{overflow-wrap:anywhere}
.ct :where(.ct-prose,.ct-you-b,.ct-think-t) code{padding:1px var(--captain-space-1);border-radius:var(--captain-radius-chip);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow)}
.ct a{color:var(--captain-ink);text-decoration:underline;text-decoration-color:var(--captain-ink-3);text-underline-offset:3px}
.ct-ref{color:var(--captain-accent-ink)}
.new .ct-nw,.ct-nw{animation:ct-nw calc(var(--captain-duration-slow) * 1.2) var(--captain-ease) both}
@keyframes ct-nw{from{opacity:0;filter:blur(2px)}}
.ct-caret{display:inline-block;width:var(--captain-space-2);height:var(--captain-space-4);margin-inline-start:2px;vertical-align:-3px;background:currentColor;animation:ct-blink calc(var(--captain-duration-slow) * 3) steps(1) infinite}
@keyframes ct-blink{50%{opacity:0}}

/* thinking */
.ct-think-h{display:inline-flex;align-items:center;gap:var(--captain-space-2);height:var(--captain-space-5);color:var(--captain-ink-3);border-radius:var(--captain-radius-chip);transition:color var(--captain-duration-fast)}
button.ct-think-h:hover,button.ct-think-h:focus-visible{color:var(--captain-ink)}
.ct-think.live .ct-think-h{color:var(--captain-ink-2)}
.ct-think.live .ct-think-h .ct-num{color:var(--captain-ink-3)}
.ct-think-t{color:var(--captain-ink-3);margin-top:var(--captain-space-1)}
.ct-think.live .ct-think-t{max-height:60px;overflow:hidden;-webkit-mask-image:linear-gradient(transparent,#000 24px);mask-image:linear-gradient(transparent,#000 24px)}
.ct-think-t.open{padding-inline-start:var(--captain-space-3);box-shadow:inset 1px 0 0 var(--captain-rim-soft)}
.ct-chev{display:inline-grid;transition:transform var(--captain-duration) var(--captain-ease);transform:rotate(-90deg);color:var(--captain-ink-3)}
[dir=rtl] .ct-chev{transform:rotate(90deg)}
.ct-chev.open{transform:none}

/* the block shell */
.ct-blk{position:relative;border-radius:calc(var(--captain-radius) - 2px)}
.new .ct-blk{animation:ct-in var(--captain-duration-slow) var(--captain-ease) both}
@keyframes ct-in{from{opacity:0;transform:translateY(4px)}}
.ct-blk.ct-hit{animation:ct-hit calc(var(--captain-duration-slow) * 5) var(--captain-ease)}
@keyframes ct-hit{0%,30%{box-shadow:0 0 0 4px var(--captain-accent-tint)}}
.ct-bh{display:flex;align-items:center;gap:var(--captain-space-2);height:var(--captain-space-6);margin-bottom:var(--captain-space-2)}
.ct-bt{display:inline-flex;align-items:center;gap:var(--captain-space-2);min-width:0;height:var(--captain-space-6);margin-inline-start:calc(var(--captain-space-2) * -1);padding-inline:var(--captain-space-2);border-radius:var(--captain-radius-chip);transition:background var(--captain-duration-fast)}
.ct-bt:hover,.ct-bt:focus-visible{background:var(--captain-hover)}
.ct-bt .n{font-weight:var(--captain-weight-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ct-bt .w{color:var(--captain-ink-3);white-space:nowrap}
.ct-bt .ct-chev{opacity:0;transition:opacity var(--captain-duration-fast),transform var(--captain-duration)}
.ct-bt:hover .ct-chev,.ct-bt:focus-visible .ct-chev,.ct-bt[aria-expanded=false] .ct-chev{opacity:1}
.ct-by{display:inline-flex;align-items:center;gap:var(--captain-space-1);color:var(--captain-ink-2);font-size:var(--captain-text-xs)}
.ct-byi{display:inline-flex;align-items:center;gap:var(--captain-space-2);animation:ct-pop calc(var(--captain-duration-slow) * 1.3) var(--d) var(--captain-ease-spring) both}
.ct-byi+.ct-byi{margin-inline-start:-6px}
@keyframes ct-pop{from{opacity:0;transform:translateX(-12px) scale(.6)}}
.ct-tools{display:inline-flex;margin-inline-start:auto;opacity:0;transition:opacity var(--captain-duration-fast)}
.ct-blk:hover .ct-tools,.ct-blk:focus-within .ct-tools{opacity:1}
.ct-tools.float{position:absolute;inset-inline-end:0;top:-4px;margin:0}
.ct-ib{position:relative;display:grid;place-items:center;width:var(--captain-control);height:var(--captain-control);border-radius:var(--captain-radius-chip);color:var(--captain-ink-3);transition:background var(--captain-duration-fast),color var(--captain-duration-fast),transform var(--captain-duration-fast)}
.ct-ib:hover,.ct-ib:focus-visible{background:var(--captain-hover);color:var(--captain-ink)}
.ct-ib:active,.ct-b:active{transform:scale(.96)}
.ct-bb{position:relative}
.ct-bb.draft>*{animation:ct-write calc(var(--captain-duration-slow) * 4.4) var(--captain-ease) both}
@keyframes ct-write{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.ct-bb.scan::after{content:'';position:absolute;inset-inline:0;top:0;height:48px;pointer-events:none;background:linear-gradient(transparent,var(--captain-accent-tint),transparent);animation:ct-scan calc(var(--captain-duration-slow) * 7.5) cubic-bezier(.45,0,.55,1) infinite}
@keyframes ct-scan{from{transform:translateY(-48px)}to{transform:translateY(360px)}}

/* actions */
.ct-acts{display:flex;flex-wrap:wrap;align-items:center;gap:var(--captain-space-2);margin-top:var(--captain-space-3)}
.ct-b{display:inline-flex;align-items:center;gap:var(--captain-space-2);height:var(--captain-control);padding-inline:var(--captain-space-3);border-radius:var(--captain-radius-chip);color:var(--captain-ink);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow);white-space:nowrap;transition:transform var(--captain-duration-fast),filter var(--captain-duration-fast),background var(--captain-duration-fast)}
.ct-b:hover,.ct-b:focus-visible{background:var(--captain-press)}
.ct-b-ink{background:var(--captain-primary);color:var(--captain-primary-ink);box-shadow:inset 0 1px 0 var(--captain-highlight),var(--captain-raise)}
.ct-b-ink:hover,.ct-b-ink:focus-visible{background:var(--captain-primary);filter:brightness(1.25)}
.ct-b-ink kbd{color:inherit;opacity:.7}
.ct-b:disabled{opacity:.4;cursor:default}
@media (pointer:coarse){.ct-b,.ct-ib{height:var(--captain-control-touch);min-width:var(--captain-control-touch)}}

/* ghost */
.ct-gh{display:flex;flex-direction:column;gap:var(--captain-space-2);padding-block:var(--captain-space-1)}
.ct-gh i,.ct-gh b{display:block;border-radius:var(--captain-radius-chip);background:linear-gradient(90deg,var(--captain-sink) 30%,var(--captain-hover) 50%,var(--captain-sink) 70%) 0 0/300% 100%;animation:ct-sh calc(var(--captain-duration-slow) * 5) linear infinite}
@keyframes ct-sh{from{background-position:100% 0}to{background-position:-200% 0}}
.ct-gl{height:var(--captain-space-3)}.ct-gl.gh{height:var(--captain-space-4)}.ct-gl.gbig{height:var(--captain-space-5)}.ct-gl.gbar{height:var(--captain-space-2)}
.ct-gcells{display:flex;gap:var(--captain-space-1)}.ct-gcells i{width:var(--ct-cell);height:var(--ct-cell)}
.ct-gcode{display:flex;flex-direction:column;gap:var(--captain-space-2);padding:var(--captain-space-3);border-radius:var(--captain-radius-inner);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow)}.ct-gcode i{height:var(--captain-space-2)}
.ct-gbars{display:flex;flex-direction:column;gap:var(--captain-space-3)}.ct-gbars i{height:var(--captain-space-2)}
.ct-gwin{display:grid;grid-template-columns:1fr 1fr;gap:var(--captain-space-3);padding:var(--captain-space-3);border-radius:var(--captain-radius-inner);box-shadow:var(--captain-raise);background:var(--captain-surface);aspect-ratio:16/8}.ct-gwin i{grid-column:1/-1;height:var(--captain-space-4)}
.ct-gtwo{display:grid;grid-template-columns:1fr 1fr;gap:var(--captain-space-3)}
.ct-gnodes{display:flex;justify-content:space-around;align-items:center;height:160px}.ct-gnodes i{width:112px;height:36px}.ct-gnodes i:nth-child(2n){margin-top:64px}

/* plan */
.ct-plan{border-radius:calc(var(--captain-radius) - 2px);background:var(--captain-surface);box-shadow:var(--captain-raise);padding:var(--captain-space-1)}
.ct-step{position:relative;display:flex;align-items:center;gap:var(--captain-space-2);min-height:40px;padding:var(--captain-space-1) var(--captain-space-2);border-radius:var(--captain-radius-chip);background:var(--captain-surface);transition:transform var(--captain-duration) var(--captain-ease),box-shadow var(--captain-duration),background var(--captain-duration-fast)}
.new .ct-step{animation:ct-in var(--captain-duration-slow) var(--d) var(--captain-ease) both}
.ct-step.lift{z-index:2;transition:none;box-shadow:var(--captain-shadow-menu);cursor:grabbing}
.ct-plan.live .ct-step:hover,.ct-plan.live .ct-step:focus-within{background:var(--captain-hover)}
.ct-grip{display:grid;place-items:center;width:var(--captain-space-5);height:var(--captain-space-6);color:var(--captain-ink-3);cursor:grab;touch-action:none;border-radius:var(--captain-radius-chip)}
.ct-grip:hover,.ct-grip:focus-visible{color:var(--captain-ink);background:var(--captain-hover)}
.ct-tick{display:grid;place-items:center;width:var(--captain-space-5);height:var(--captain-space-6);color:var(--captain-success)}
.ct-tick i{width:var(--captain-space-2);height:var(--captain-space-2);border-radius:2px;box-shadow:inset 0 0 0 1.5px var(--captain-ink-3)}
.ct-step-t{flex:1;min-width:0;padding-block:var(--captain-space-1);border-radius:var(--captain-radius-chip)}
.ct-plan.live .ct-step-t{cursor:text}
.ct-step-in{flex:1;min-width:0;height:var(--captain-space-6);margin-inline:calc(var(--captain-space-2) * -1);padding-inline:var(--captain-space-2);border-radius:var(--captain-radius-chip);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow),inset 0 0 0 1px var(--captain-rim-strong);cursor:text}
.ct-step-a{display:inline-flex;align-items:center;gap:var(--captain-space-1);color:var(--captain-ink-3);font-size:var(--captain-text-xs)}
.ct-x{min-width:20px}
.ct-step-rm{display:grid;place-items:center;width:var(--captain-space-5);height:var(--captain-space-5);border-radius:var(--captain-radius-chip);color:var(--captain-ink-3);opacity:0;transition:opacity var(--captain-duration-fast)}
.ct-step:hover .ct-step-rm,.ct-step:focus-within .ct-step-rm{opacity:1}.ct-step-rm:hover,.ct-step-rm:focus-visible{color:var(--captain-danger);background:var(--captain-hover)}
.ct-plan .ct-acts{margin:var(--captain-space-1);padding-top:var(--captain-space-2);box-shadow:0 -1px 0 var(--captain-rim-soft)}
.is-delegating .ct-step-a .ct-mk{animation:ct-pop calc(var(--captain-duration-slow) * 1.3) calc(var(--d) + 200ms) var(--captain-ease-spring) both}
.is-reviewing .ct-tick i{box-shadow:none;background:var(--captain-success)}

/* swarm: empty wells fill with colour while agents work, and turn solid when they finish */
.ct-swarm{display:flex;flex-direction:column;gap:var(--captain-space-1)}
.ct-lane{display:flex;flex-wrap:wrap;align-items:center;column-gap:var(--captain-space-4);min-height:40px}
.ct-lane-t{flex:1;min-width:160px;color:var(--captain-ink-2)}
.ct-cells{flex:none;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:var(--captain-space-1);max-width:62%}
.ct-cell{--h:var(--captain-ink-3);position:relative;display:grid;place-items:center;width:var(--ct-cell);height:var(--ct-cell);border-radius:calc(var(--captain-radius-chip) + 1px);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow);color:var(--captain-ink-3);transition:background var(--captain-duration-slow),color var(--captain-duration-slow),transform var(--captain-duration-fast),box-shadow var(--captain-duration-slow)}
.ct-cell:hover,.ct-cell:focus-visible{transform:translateY(-1px)}
.ct-cell.queued .ct-mk{opacity:.4}
.ct-cell.working{background:color-mix(in oklab,var(--h) 16%,var(--captain-surface));box-shadow:inset 0 0 0 1px color-mix(in oklab,var(--h) 45%,transparent);color:var(--h)}
.ct-cell.done{background:var(--captain-primary);box-shadow:inset 0 1px 0 var(--captain-highlight),var(--captain-raise);color:var(--captain-primary-ink)}
.ct-cell.needs{background:var(--captain-accent);box-shadow:0 0 0 3px var(--captain-accent-tint);color:#fff}
.ct-cell.failed{box-shadow:inset 0 0 0 1.5px var(--captain-danger);color:var(--captain-danger);background:color-mix(in srgb,var(--captain-danger) 9%,transparent)}
.ct-cell[aria-pressed=true]{box-shadow:0 0 0 1.5px var(--captain-ground),0 0 0 3px var(--captain-ink)}
.fan .ct-cell{animation:ct-fan calc(var(--captain-duration-slow) * 1.6) var(--d) var(--captain-ease-spring) both}
@keyframes ct-fan{from{opacity:0;transform:translateX(-32px) scale(.4)}}
.ct-swarm.big .ct-cell{--ct-cell:var(--captain-space-2);border-radius:2px}
.ct-agent-line{flex-basis:100%;display:flex;align-items:center;gap:var(--captain-space-2);padding:var(--captain-space-1) 0 var(--captain-space-2);color:var(--captain-ink-2)}
.ct-agent-line b{color:var(--captain-ink)}
.ct-ask{margin-top:var(--captain-space-2);padding:var(--captain-space-3);border-radius:var(--captain-radius-inner);background:color-mix(in oklab,var(--captain-accent) 7%,var(--captain-surface));box-shadow:inset 0 0 0 1px color-mix(in oklab,var(--captain-accent) 28%,transparent)}
.ct-ask-q{display:flex;align-items:center;gap:var(--captain-space-2);flex-wrap:wrap}

/* tree and code */
.ct-well{border-radius:var(--captain-radius-inner);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow);padding:var(--captain-space-1)}
.ct-tree{display:flex;flex-direction:column;padding-block:var(--captain-space-1)}
.ct-plan-l{display:flex;flex-direction:column}
.ct-tr{display:flex;align-items:center;gap:var(--captain-space-2);width:100%;height:28px;padding-inline-end:var(--captain-space-2);border-radius:var(--captain-radius-chip);color:var(--captain-ink-2);font-size:var(--captain-text-xs);white-space:nowrap}
.ct-tr.dir{color:var(--captain-ink-3)}
button.ct-tr:hover,button.ct-tr:focus-visible{background:var(--captain-hover);color:var(--captain-ink)}
.ct-tr[aria-current=true]{background:var(--captain-surface);box-shadow:var(--captain-raise);color:var(--captain-ink)}
.ct-tr .n{overflow:hidden;text-overflow:ellipsis}
.ct-pm{display:inline-flex;gap:var(--captain-space-2);margin-inline-start:auto;font-size:var(--captain-text-xs)}
.ct-pm i{font-style:normal}.ct-pm .a{color:var(--captain-success)}.ct-pm .d{color:var(--captain-danger)}
.ct-bt .ct-pm{margin-inline-start:0}
.ct-diff{display:grid;gap:var(--captain-space-2)}
.ct-diff.two{grid-template-columns:minmax(160px,30%) 1fr;align-items:start}
.ct-diff .ct-tree{position:sticky;top:var(--captain-space-2)}
.ct-code{min-width:0;border-radius:var(--captain-radius-inner);background:var(--captain-surface);box-shadow:var(--captain-raise);overflow:hidden}
.ct-code-h{display:flex;align-items:center;gap:var(--captain-space-2);height:36px;padding-inline:var(--captain-space-3);color:var(--captain-ink-2);font-size:var(--captain-text-xs);box-shadow:inset 0 -1px 0 var(--captain-rim-soft)}
.ct-code-b{padding-block:var(--captain-space-1);overflow-x:auto}
.ct-ln{display:grid;grid-template-columns:36px 36px 16px 1fr;min-height:20px}
.ct-ln .o,.ct-ln .sg{color:var(--captain-ink-3);font-family:var(--captain-font-mono);font-size:var(--captain-text-xs);line-height:20px;user-select:none}
.ct-ln .o{padding-inline-end:var(--captain-space-2);text-align:end}
.ct-ln code{white-space:pre;padding-inline-end:var(--captain-space-4)}
.ct-ln:is(.add,.del) .o{color:var(--captain-ink-2)}
.ct-ln.add{background:var(--captain-transcript-add)}.ct-ln.add .sg{color:var(--captain-success)}
.ct-ln.del{background:var(--captain-transcript-del)}.ct-ln.del .sg{color:var(--captain-danger)}
.ct-skip{display:flex;align-items:center;gap:var(--captain-space-2);height:28px;padding-inline-start:44px;color:var(--captain-ink-3);font-size:var(--captain-text-xs);background:var(--captain-sink)}
.ct-more{display:block;width:100%;height:var(--captain-space-6);color:var(--captain-ink-2);font-size:var(--captain-text-xs);text-align:center;box-shadow:inset 0 1px 0 var(--captain-rim-soft);transition:background var(--captain-duration-fast)}
.ct-more:hover,.ct-more:focus-visible{background:var(--captain-hover);color:var(--captain-ink)}
.ct-note{display:flex;align-items:center;gap:var(--captain-space-2);margin:var(--captain-space-1) var(--captain-space-3) var(--captain-space-1) 88px;padding:var(--captain-space-2) var(--captain-space-3);border-radius:var(--captain-radius-inner);background:var(--captain-surface);box-shadow:var(--captain-shadow-menu);font-family:var(--captain-font);font-size:var(--captain-text-xs);line-height:16px;color:var(--captain-ink-2);animation:ct-pop calc(var(--captain-duration-slow) * 1.3) var(--captain-duration-slow) var(--captain-ease-spring) both}
.ct-note b{color:var(--captain-ink);white-space:nowrap}
.kc{color:var(--captain-ink-3)}.ks{color:var(--captain-transcript-code-s)}.kk{color:var(--captain-transcript-code-k)}.kn{color:var(--captain-transcript-code-n)}.kt{color:var(--captain-transcript-code-t)}.kf{color:var(--captain-transcript-code-f)}.kp{color:var(--captain-transcript-code-p)}

/* terminal: the one dark slab, in both themes */
.ct-term{border-radius:var(--captain-radius-inner);background:var(--captain-transcript-term);color:var(--captain-transcript-term-ink);box-shadow:var(--captain-shadow);overflow:hidden}
.ct-term-c{display:flex;gap:var(--captain-space-2);padding:var(--captain-space-3) var(--captain-space-4) var(--captain-space-1);color:#EDEDEB}
.ct-term-c code{white-space:pre-wrap;overflow-wrap:anywhere}
.ct-pr{font-family:var(--captain-font-mono);font-size:var(--captain-text-xs);line-height:20px;color:var(--captain-transcript-term-ink-3)}
.ct-term .kk{color:#B9A6FF}.ct-term .ks{color:#7FD4A6}.ct-term .kn{color:#F0A868}.ct-term .kc{color:var(--captain-transcript-term-ink-3)}.ct-term .kf{color:#7FD0D6}.ct-term .kt{color:#94AEFF}.ct-term .kp{color:#D9A6E8}
.ct-term-o{padding:0 var(--captain-space-4) var(--captain-space-2) var(--captain-space-6);color:var(--captain-transcript-term-ink-2);white-space:pre-wrap;overflow-wrap:anywhere}
.ct-term-o>span{display:block}
.ct-term-o .g{color:#7FD4A6}.ct-term-o .e{color:#FF8A78}
.ct-term-more{display:block;margin:0 0 var(--captain-space-1) var(--captain-space-6);color:var(--captain-transcript-term-ink-3);font-size:var(--captain-text-xs);height:var(--captain-space-5);border-radius:var(--captain-radius-chip);padding-inline:var(--captain-space-1)}
.ct-term-more:hover,.ct-term-more:focus-visible{color:#EDEDEB;background:rgba(255,255,255,.08)}
.ct-term-f{display:flex;gap:var(--captain-space-3);padding:var(--captain-space-2) var(--captain-space-4);color:var(--captain-transcript-term-ink-3);font-size:var(--captain-text-xs);line-height:16px;box-shadow:inset 0 1px 0 rgba(255,255,255,.07)}
.ct-term-f .g{color:#7FD4A6}.ct-term-f .e{color:#FF8A78}
.ct-term .ct-caret{background:#EDEDEB;height:14px;vertical-align:-2px}

/* preview */
.ct-win{border-radius:calc(var(--captain-radius) - 2px);background:var(--captain-surface);box-shadow:var(--captain-raise);overflow:hidden}
.ct-win-h{display:flex;align-items:center;justify-content:center;height:36px;box-shadow:inset 0 -1px 0 var(--captain-rim-soft)}
.ct-url{padding-inline:var(--captain-space-3);height:var(--captain-space-5);line-height:24px;border-radius:var(--captain-radius-chip);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow);color:var(--captain-ink-2);font-size:var(--captain-text-xs);max-width:70%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ct-win-b{position:relative;overflow:hidden;user-select:none;container-type:inline-size}
.ct-shot{position:absolute;inset:0}
.ct-shot>*{width:100%;height:100%}
.ct-shot img{display:block;object-fit:cover}
.ct-split{position:absolute;top:0;bottom:0;width:0;cursor:ew-resize;touch-action:none;z-index:2}
.ct-split::before{content:'';position:absolute;top:0;bottom:0;left:-.75px;width:1.5px;background:#fff;box-shadow:0 0 0 .5px rgba(0,0,0,.25)}
.ct-split::after{content:'';position:absolute;top:0;bottom:0;left:-16px;width:32px}
.ct-split i{position:absolute;top:50%;left:-20px;display:grid;place-items:center;width:40px;height:40px;margin-top:-20px;border-radius:20px;background:#fff;color:#171717;box-shadow:0 0 0 .5px rgba(0,0,0,.15),0 8px 24px -6px rgba(0,0,0,.35);transition:transform var(--captain-duration-fast);z-index:1}
.ct-split:hover i,.ct-split:active i,.ct-split:focus-visible i{transform:scale(1.08)}
.ct-lab{position:absolute;bottom:var(--captain-space-3);padding-inline:var(--captain-space-2);height:var(--captain-space-5);line-height:24px;border-radius:var(--captain-radius-chip);background:rgba(20,20,20,.78);color:#fff;font-size:var(--captain-text-xs);transition:opacity var(--captain-duration);pointer-events:none}
.ct-lab.l{left:var(--captain-space-3)}.ct-lab.r{right:var(--captain-space-3)}

/* tests */
.ct-big{display:flex;align-items:baseline;gap:var(--captain-space-2);flex-wrap:wrap}
.ct-big b{font-size:var(--captain-text-xl);line-height:24px;letter-spacing:-.02em}
.ct-big span{color:var(--captain-ink-2)}
.ct-tests{display:flex;flex-direction:column;gap:var(--captain-space-3)}
.ct-strip{display:flex;flex-wrap:wrap;gap:2px}
.ct-strip i{width:var(--captain-space-2);height:var(--captain-space-2);border-radius:2px;background:var(--captain-success);transition:background var(--captain-duration)}
.ct-strip i.f{background:var(--captain-danger)}.ct-strip i.s{background:var(--captain-ink-3);opacity:.5}.ct-strip i.r{background:var(--captain-sink);box-shadow:var(--captain-sink-shadow)}
.ct-fail{padding:var(--captain-space-2) var(--captain-space-3);border-radius:var(--captain-radius-inner);background:color-mix(in srgb,var(--captain-danger) 8%,transparent)}
.ct-fail-t{display:flex;align-items:center;gap:var(--captain-space-2);color:var(--captain-danger)}
.ct-fail-t span:first-of-type{color:var(--captain-ink)}
.ct-fail-t .ct-dim{margin-inline-start:auto;font-size:var(--captain-text-xs)}
.ct-fail code{display:block;margin-top:var(--captain-space-1);padding-inline-start:20px;color:var(--captain-ink-2);white-space:pre-wrap}

/* timeline */
.ct-tl{display:flex;flex-direction:column;gap:var(--captain-space-1);padding:var(--captain-space-3) var(--captain-space-4);border-radius:var(--captain-radius-inner);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow)}
.ct-tl-r{display:grid;grid-template-columns:120px 1fr;align-items:center;gap:var(--captain-space-3);height:28px}
.ct-tl-a{display:inline-flex;align-items:center;gap:var(--captain-space-2);color:var(--captain-ink-2);font-size:var(--captain-text-xs);white-space:nowrap;overflow:hidden}
.ct-tl-t{position:relative;display:block;height:100%;direction:ltr}
.ct .ct-tl-t i{position:absolute;top:var(--captain-space-2);height:var(--captain-space-3);border-radius:3px;background:var(--h);transform-origin:left}
.ct .ct-tl-t i.failed{background:var(--captain-danger)}.ct .ct-tl-t i.waiting{background:var(--captain-accent)}.ct .ct-tl-t i.idle{opacity:.25}
.new .ct-tl-t i{animation:ct-grow calc(var(--captain-duration-slow) * 2) var(--d) var(--captain-ease) both}
@keyframes ct-grow{from{transform:scaleX(0)}}
.ct-tl-r.ax{height:20px}
.ct-tl-t em{position:absolute;top:2px;transform:translateX(-50%);font-style:normal;font-size:var(--captain-text-xs);line-height:16px;color:var(--captain-ink-2)}
.ct-tl-t em:first-child{transform:none}
.ct-now{position:absolute;top:0;bottom:0;width:1.5px;margin-left:-.75px;background:var(--captain-ink)}

/* conflict */
.ct-vs{display:grid;grid-template-columns:1fr 1fr;gap:var(--captain-space-2)}
.ct-side{min-width:0;padding:var(--captain-space-3);border-radius:var(--captain-radius-inner);background:var(--captain-surface);box-shadow:var(--captain-raise);transition:background var(--captain-duration),box-shadow var(--captain-duration)}
.ct-side.won{box-shadow:0 0 0 1.5px var(--captain-ink),var(--captain-raise)}
.ct-side.lost{background:transparent;box-shadow:inset 0 0 0 1px var(--captain-rim)}.ct-side.lost .ct-mk{filter:grayscale(1)}
.ct-side-h{display:flex;align-items:center;gap:var(--captain-space-2);flex-wrap:wrap;margin-bottom:var(--captain-space-2)}
.ct-side-h span{color:var(--captain-ink-2)}
.ct-snip{padding:var(--captain-space-2) var(--captain-space-3);border-radius:var(--captain-radius-chip);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow);white-space:pre;overflow-x:auto}
.ct-q{margin-top:var(--captain-space-3)}
.ct-choice .ct-q{margin:0 0 var(--captain-space-2)}

/* choice */
.ct-choice{display:flex;flex-direction:column;gap:var(--captain-space-1)}
.ct-opt{display:flex;align-items:center;gap:var(--captain-space-3);min-height:44px;padding:var(--captain-space-2) var(--captain-space-3);border-radius:var(--captain-radius-inner);background:var(--captain-surface);box-shadow:var(--captain-raise);transition:transform var(--captain-duration-fast),opacity var(--captain-duration),box-shadow var(--captain-duration)}
.ct-opt:not(:disabled):hover,.ct-opt:not(:disabled):focus-visible{transform:translateY(-1px);background:color-mix(in srgb,var(--captain-hover) 100%,var(--captain-surface))}
.ct-opt kbd{display:grid;place-items:center;width:20px;height:20px;border-radius:var(--captain-radius-chip);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow)}
.ct-opt-t{flex:1;min-width:0;display:flex;gap:var(--captain-space-2);flex-wrap:wrap}
.ct-opt-t span{color:var(--captain-ink-2)}
.ct-opt[aria-checked=true]{box-shadow:0 0 0 1.5px var(--captain-ink),var(--captain-raise)}.ct-opt.off{opacity:.4}
.ct-opt:disabled{cursor:default}

/* cost */
.ct-cost{display:flex;flex-direction:column;gap:var(--captain-space-3)}
.ct-track{height:var(--captain-space-2);border-radius:var(--captain-radius-chip);background:var(--captain-sink);box-shadow:var(--captain-sink-shadow);overflow:hidden}
.ct-bar{display:flex;gap:2px;height:100%}
.ct-bar i{height:100%;background:var(--h);transform-origin:left}
.new .ct-bar i{animation:ct-grow calc(var(--captain-duration-slow) * 2.2) var(--captain-ease) both}
.ct-legend{display:flex;flex-wrap:wrap;gap:var(--captain-space-1) var(--captain-space-4);color:var(--captain-ink-2);font-size:var(--captain-text-xs)}
.ct-legend>li{display:inline-flex;align-items:center;gap:var(--captain-space-1)}
.ct-legend .ct-dim{margin-inline-start:var(--captain-space-1)}

/* diagram */
.ct-dia{border-radius:calc(var(--captain-radius) - 2px);background:var(--captain-surface);box-shadow:var(--captain-raise);padding:var(--captain-space-2)}
.ct-dia svg{display:block;width:100%;height:auto;overflow:visible}
.ct-n rect{fill:var(--captain-ground);stroke:var(--captain-rim);stroke-width:1}
.ct-n text{fill:var(--captain-ink);font-size:13px;text-anchor:middle;font-weight:var(--captain-weight-strong)}
.ct-n.new rect{fill:color-mix(in oklab,var(--captain-success) 10%,var(--captain-surface));stroke:color-mix(in oklab,var(--captain-success) 50%,transparent)}
.ct-n.you rect{fill:var(--captain-primary)}.ct-n.you text{fill:var(--captain-primary-ink)}
.ct-e{fill:none;stroke:var(--captain-ink-3);stroke-width:1.5}
.ct-e.hot{stroke:var(--captain-ink)}
.flow .ct-e.hot{stroke-dasharray:4 6;animation:ct-flow calc(var(--captain-duration-slow) * 3) linear infinite}
@keyframes ct-flow{to{stroke-dashoffset:-20}}
.ct-ah{fill:var(--captain-ink-3)}
.ct-el{fill:var(--captain-ink-3);font-size:12px}

/* floating chips */
.ct-float{position:absolute;inset-inline:0;bottom:var(--captain-space-4);display:flex;justify-content:center;gap:var(--captain-space-2);pointer-events:none}
.ct-chip{pointer-events:auto;display:inline-flex;align-items:center;gap:var(--captain-space-2);height:var(--captain-control);padding-inline:var(--captain-space-3);border-radius:var(--captain-radius-inner);background:var(--captain-surface);box-shadow:var(--captain-shadow-menu);color:var(--captain-ink);font-size:var(--captain-text-xs);animation:ct-in var(--captain-duration) var(--captain-ease) both;transition:transform var(--captain-duration-fast)}
.ct-chip:hover,.ct-chip:focus-visible{transform:translateY(-1px);background:color-mix(in srgb,var(--captain-hover) 100%,var(--captain-surface))}.ct-chip:active{transform:scale(.97)}
.ct-chip.acc{color:var(--captain-accent-ink)}

/* tooltips */
:where(.ct [data-tip]){position:relative}
.ct [data-tip]:hover::after,.ct [data-tip]:focus-visible::after{content:attr(data-tip);position:absolute;z-index:var(--captain-z-menu);left:50%;bottom:calc(100% + 6px);transform:translateX(-50%);pointer-events:none;white-space:nowrap;padding:var(--captain-space-1) var(--captain-space-2);border-radius:var(--captain-radius-chip);background:var(--captain-primary);color:var(--captain-primary-ink);font:400 12px/16px var(--captain-font);letter-spacing:0;animation:ct-tip var(--captain-duration-fast) var(--captain-duration-slow) both}
@keyframes ct-tip{from{opacity:0}}

@media (max-width:560px){
  .ct-in{padding-inline:var(--captain-space-4)}
  .ct-tb,.ct-turn .ct-ev{padding-inline-start:0}
  .ct-diff.two{grid-template-columns:1fr}.ct-diff .ct-tree{position:static}
  .ct-vs{grid-template-columns:1fr}
  .ct-cells{max-width:none;justify-content:flex-start}
  .ct-tl-r{grid-template-columns:88px 1fr}
  .ct-tools{opacity:1}
}
@media (prefers-reduced-motion:reduce){.ct *,.ct *::before,.ct *::after{animation-iteration-count:1!important;scroll-behavior:auto!important}}
`;
