export const styles = {
  page: "voc-page [padding-top:0]",
  header:
    "voc-header flex items-start justify-between gap-[24px] mb-[24px] [&_h1]:[margin:12px_0] [&_h1]:[font-size:clamp(2rem,_4.4vw,_3.25rem)] [&_h1]:font-black [&_h1]:[line-height:1.15] [&_h1]:[text-wrap:balance] [&_h1_em]:[color:var(--indigo)] [&_p]:[max-width:60ch] [&_p]:m-0 [&_p]:[color:var(--text-muted)] [&_p]:font-semibold [@media(max-width:680px)]:mb-[20px]",
  headerIcon:
    "voc-headerIcon grid place-items-center [flex:none] w-[64px] h-[64px] rounded-[22px] [background:var(--lavender)] [color:var(--indigo-deep)] [@media(max-width:680px)]:hidden",
  tabs: "voc-tabs inline-flex flex-wrap items-center gap-[4px] mb-[24px] p-[4px] [border-radius:var(--radius-pill)] [background:rgba(222,_219,_253,_0.6)] relative [&[data-slide=on]_.voc-tab[aria-current=page]]:bg-transparent [&[data-slide=on]_.voc-tab[aria-current=page]]:[box-shadow:none] [@media(max-width:680px)]:flex [@media(max-width:680px)]:w-full [@media(max-width:680px)]:gap-[2px]",
  tabIndicator:
    "voc-tabIndicator [border-radius:var(--radius-pill)] [background:var(--indigo)] [box-shadow:0_8px_18px_-8px_var(--indigo-glow)]",
  tab: "voc-tab relative [z-index:1] flex items-center gap-[8px] min-h-[44px] [padding:0_20px] border-0 [border-radius:var(--radius-pill)] bg-transparent [color:var(--ink)] text-[14px] font-extrabold [transition:background_0.25s,_color_0.25s,_transform_var(--dur-base)_var(--spring)] [&:hover:not([aria-current=page])]:[background:rgba(255,_255,_255,_0.7)] [&[aria-current=page]]:[background:var(--indigo)] [&[aria-current=page]]:text-white [&[aria-current=page]]:[box-shadow:0_8px_18px_-8px_var(--indigo-glow)] [@media(max-width:680px)]:[flex:1] [@media(max-width:680px)]:justify-center [@media(max-width:680px)]:gap-[5px] [@media(max-width:680px)]:[padding:0_6px] [@media(max-width:680px)]:text-[13px]",
  toolbar:
    "voc-toolbar grid [grid-template-columns:minmax(180px,_1fr)_150px_170px_auto] [align-items:end] gap-[14px] mb-[24px] [padding:18px_20px] [border:1px_solid_var(--glass-line)] [border-radius:var(--radius-lg)] [background:var(--glass-bg-solid)] [box-shadow:var(--glass-shadow)] [@media(max-width:1250px)]:[grid-template-columns:minmax(180px,_1fr)_140px] [@media(max-width:767px)]:[background:rgba(255,_255,_255,_0.92)] [@media(max-width:680px)]:[grid-template-columns:1fr_1fr] [@media(max-width:680px)]:gap-[12px] [@media(max-width:680px)]:p-[16px] [@media(max-width:680px)]:[&_.voc-field:first-child]:[grid-column:1_/_-1] [@media(max-width:680px)]:[&_.voc-primary]:w-full",
  deckToolbar:
    "voc-deckToolbar [grid-template-columns:minmax(180px,_1fr)_180px_auto] [@media(max-width:1250px)]:[grid-template-columns:minmax(180px,_1fr)_140px_auto] [@media(max-width:680px)]:[grid-template-columns:1fr_1fr] [@media(max-width:680px)]:gap-[12px] [@media(max-width:680px)]:p-[16px]",
  savedToolbar:
    "voc-savedToolbar [grid-template-columns:minmax(140px,_200px)_auto] [justify-content:start] [@media(max-width:680px)]:[&_.voc-field:first-child]:[grid-column:auto]",
  field:
    "voc-field grid gap-[8px] min-w-0 [color:var(--text-muted)] text-[13px] font-extrabold [&_input]:w-full [&_input]:h-[46px] [&_input]:[padding:0_14px] [&_input]:[border:1.5px_solid_var(--border-subtle)] [&_input]:[border-radius:var(--radius-sm)] [&_input]:bg-white [&_input]:[color:var(--ink)] [&_input]:[font:inherit] [&_input]:text-[14px] [&_input]:font-semibold [&_input]:[outline-offset:2px] [&_select]:w-full [&_select]:h-[46px] [&_select]:[padding:0_14px] [&_select]:[border:1.5px_solid_var(--border-subtle)] [&_select]:[border-radius:var(--radius-sm)] [&_select]:bg-white [&_select]:[color:var(--ink)] [&_select]:[font:inherit] [&_select]:text-[14px] [&_select]:font-semibold [&_select]:[outline-offset:2px] [&_input:focus]:[border-color:var(--indigo)] [&_input:focus]:[outline:2px_solid_transparent] [&_input:focus]:[box-shadow:0_0_0_4px_var(--indigo-wash)] [&_select:focus]:[border-color:var(--indigo)] [&_select:focus]:[outline:2px_solid_transparent] [&_select:focus]:[box-shadow:0_0_0_4px_var(--indigo-wash)] [@media(max-width:600px)]:[&_input]:text-[16px] [@media(max-width:600px)]:[&_select]:text-[16px] [&_input::placeholder]:[color:#9396a4]",
  inputWrap:
    "voc-inputWrap relative [&_svg]:absolute [&_svg]:[left:15px] [&_svg]:[top:14px] [&_svg]:[color:#8a8ba0] [&_svg]:pointer-events-none [&_input]:[padding-left:42px]",
  resultBar:
    "voc-resultBar flex items-center justify-between gap-[16px] [margin:24px_0_16px] [&_h2]:m-0 [&_h2]:[font-size:1.25rem] [&_h2]:font-black [&_p]:m-0 [&_p]:[color:var(--text-muted)] [&_p]:text-[14px] [&_p]:font-semibold [&_p]:[line-height:1.6] [@media(max-width:680px)]:items-start",
  muted:
    "voc-muted m-0 [color:var(--text-muted)] text-[14px] font-semibold [line-height:1.6]",
  wordGrid:
    "voc-wordGrid grid [grid-template-columns:repeat(3,_minmax(0,_1fr))] gap-[18px] [@media(max-width:1250px)]:[grid-template-columns:repeat(2,_minmax(0,_1fr))] [@media(max-width:680px)]:[grid-template-columns:1fr]",
  wordCard:
    "voc-wordCard flex flex-col gap-[16px] min-w-0 p-[22px] [border:1px_solid_var(--glass-line)] [border-radius:var(--radius-lg)] [background:var(--glass-bg-solid)] [box-shadow:var(--glass-shadow)] [transition:transform_var(--dur-base)_var(--spring),_box-shadow_var(--dur-base)] [&:hover]:[transform:translateY(-3px)] [&:hover]:[box-shadow:var(--glass-shadow),_0_22px_40px_-22px_rgba(90,_84,_232,_0.4)] [@media(max-width:767px)]:[background:rgba(255,_255,_255,_0.92)] [@media(max-width:680px)]:p-[20px] [@media(prefers-reduced-motion:reduce)]:[transition:none]! [@media(prefers-reduced-motion:reduce)]:[animation:none]!",
  wordTop:
    "voc-wordTop flex items-start justify-between gap-[14px] [&_h2]:[margin:0_0_6px] [&_h2]:[font-size:1.625rem] [&_h2]:font-black [&_h2]:[line-height:1.2] [&_h2]:wrap-anywhere [&_h3]:[margin:0_0_6px] [&_h3]:[font-size:1.625rem] [&_h3]:font-black [&_h3]:[line-height:1.2] [&_h3]:wrap-anywhere",
  ipa: "voc-ipa [color:var(--indigo-deep)] [font-family:'Segoe_UI',_'Noto_Sans',_'DejaVu_Sans',_Arial,_sans-serif] text-[14px] font-semibold",
  senseList:
    "voc-senseList grid [flex:1] gap-[12px] m-0 p-0 [list-style:none] [&_li]:[padding-top:12px] [&_li]:[border-top:1px_solid_rgba(32,_34,_59,_0.08)] [&_p]:[margin:6px_0_0] [&_p]:[color:var(--ink)] [&_p]:text-[15px] [&_p]:font-semibold [&_p]:[line-height:1.6]",
  badges: "voc-badges flex flex-wrap items-center gap-[6px]",
  badge:
    "voc-badge [padding:2px_10px] [border-radius:var(--radius-pill)] [background:var(--lavender)] [color:var(--indigo-deep)] text-[12px] font-extrabold [line-height:1.6]",
  level:
    "voc-level [background:var(--lime)] [color:var(--ink)] [&[data-level=B2]]:[background:var(--peach)] [&[data-level=C1]]:[background:var(--peach)] [&[data-level=C2]]:[background:var(--peach)]",
  cardFooter:
    "voc-cardFooter flex flex-wrap items-center justify-between gap-[8px] [margin-top:auto]",
  notice:
    "voc-notice flex flex-wrap items-center gap-[12px] [margin:18px_0] [padding:14px_18px] [border-radius:var(--radius-md)] text-[14px] font-semibold [line-height:1.6] [border:1px_solid_rgba(90,_84,_232,_0.18)] [background:rgba(222,_219,_253,_0.55)] [color:var(--text-muted)]",
  error:
    "voc-error flex flex-wrap items-center gap-[12px] [margin:18px_0] [padding:14px_18px] [border-radius:var(--radius-md)] text-[14px] font-semibold [line-height:1.6] [border:1px_solid_rgba(192,_57,_43,_0.25)] [background:var(--danger-soft)] [color:var(--danger)]",
  dueBanner:
    "voc-dueBanner flex flex-wrap items-center justify-between gap-[20px] mb-[24px] [padding:22px_26px] [border:1px_solid_var(--glass-line)] [border-radius:var(--radius-xl)] [background:linear-gradient(120deg,_rgba(222,_219,_253,_0.9),_rgba(199,_242,_220,_0.8))] [box-shadow:var(--glass-shadow)] [&_h2]:[margin:4px_0_6px] [&_h2]:[font-size:1.375rem] [&_h2]:font-black [&_p]:m-0 [&_p]:[color:var(--text-muted)] [&_p]:text-[14px] [&_p]:font-semibold [&_.voc-primary]:[border-color:var(--lime)] [&_.voc-primary]:[background:var(--lime)] [&_.voc-primary]:[color:var(--ink)] [&_.voc-primary]:[box-shadow:0_10px_22px_-12px_rgba(120,_150,_30,_0.7)] [&_.voc-primary:hover:not(:disabled)]:[background:#cdeb6f]",
  deckGrid:
    "voc-deckGrid grid [grid-template-columns:repeat(3,_minmax(0,_1fr))] gap-[20px] [@media(max-width:1250px)]:[grid-template-columns:repeat(2,_minmax(0,_1fr))] [@media(max-width:680px)]:[grid-template-columns:1fr]",
  deckCard:
    "voc-deckCard flex flex-col min-w-0 overflow-hidden [border:1px_solid_var(--glass-line)] [border-radius:var(--radius-xl)] [background:var(--glass-bg-solid)] [box-shadow:var(--glass-shadow)] [transition:transform_var(--dur-base)_var(--spring),_box-shadow_var(--dur-base)] [&:hover]:[transform:translateY(-4px)] [&:hover]:[box-shadow:var(--glass-shadow),_0_26px_44px_-24px_rgba(90,_84,_232,_0.45)] [@media(max-width:767px)]:[background:rgba(255,_255,_255,_0.92)] [@media(prefers-reduced-motion:reduce)]:[transition:none]! [@media(prefers-reduced-motion:reduce)]:[animation:none]!",
  deckCover:
    "voc-deckCover flex items-center justify-between h-[100px] p-[22px] [background:linear-gradient(135deg,_#dedbfd,_var(--lavender-wash))] [color:var(--indigo-deep)] [&[data-tone=green]]:[background:linear-gradient(135deg,_#c7f2dc,_#e6f9ef)] [&[data-tone=green]]:[color:var(--success)] [&[data-tone=peach]]:[background:linear-gradient(135deg,_#ffe1cb,_#fff0e4)] [&[data-tone=peach]]:[color:#9a5b2a] [&>svg]:w-[42px] [&>svg]:h-[42px] [&>svg]:[stroke-width:1.5]",
  deckBody:
    "voc-deckBody flex [flex:1] flex-col gap-[14px] p-[22px] [&_h3]:m-0 [&_h3]:[font-size:1.125rem] [&_h3]:font-black [&_h3]:[line-height:1.4] [&_p]:[flex:1] [&_p]:m-0 [&_p]:[color:var(--text-muted)] [&_p]:text-[14px] [&_p]:font-semibold [&_p]:[line-height:1.7] [&_.voc-secondary]:justify-between",
  detail: "voc-detail max-w-[850px] [margin:20px_auto_0]",
  detailHero:
    "voc-detailHero [margin:20px_0] p-[28px] [border:1px_solid_var(--glass-line)] [border-radius:var(--radius-xl)] [background:linear-gradient(135deg,_rgba(222,_219,_253,_0.85),_rgba(199,_242,_220,_0.6))] [&_h2]:[margin:0_0_9px] [&_h2]:[font-size:clamp(2rem,_5vw,_2.75rem)] [&_h2]:font-black [&_h2]:[line-height:1.2] [&_h2]:wrap-anywhere [@media(max-width:680px)]:p-[22px]",
  senseCard:
    "voc-senseCard [margin:16px_0] p-[24px] [border:1px_solid_var(--glass-line)] [border-radius:var(--radius-lg)] [background:var(--glass-bg-solid)] [box-shadow:var(--glass-shadow)] [@media(max-width:767px)]:[background:rgba(255,_255,_255,_0.92)]",
  senseHeading:
    "voc-senseHeading flex flex-wrap items-center gap-[10px] [margin:12px_0_15px] [&_h3]:m-0 [&_h3]:[font-size:1.1875rem] [&_h3]:font-black [&_h3]:[line-height:1.5]",
  definition:
    "voc-definition mb-[16px] [color:var(--text-muted)] text-[15px] font-semibold [line-height:1.7]",
  example:
    "voc-example [margin:12px_0_20px] [padding:16px_18px] [border-left:4px_solid_var(--lime)] [border-radius:0_16px_16px_0] [background:rgba(247,_247,_242,_0.9)] [&_p]:m-0 [&_p]:text-[15px] [&_p]:font-semibold [&_p]:[line-height:1.7] [&_p+p]:mt-[7px] [&_p+p]:[color:var(--text-muted)] [&_p+p]:text-[14px]",
  study: "voc-study max-w-[850px] [margin:20px_auto]",
  studyHeading:
    "voc-studyHeading flex items-center justify-between gap-[16px] [margin:20px_0_14px] [&_h2]:m-0 [&_h2]:[font-size:1.25rem] [&_h2]:font-black [&_h2]:[line-height:1.45]",
  counter:
    "voc-counter [color:var(--text-muted)] text-[13px] font-extrabold whitespace-nowrap",
  progress:
    "voc-progress h-[10px] mb-[20px] overflow-hidden rounded-[99px] [background:rgba(32,_34,_59,_0.08)] [&>span]:block [&>span]:[height:100%] [&>span]:[border-radius:inherit] [&>span]:[background:linear-gradient(90deg,_var(--indigo),_var(--indigo-soft))] [&>span]:[transition:width_0.4s_var(--ease)]",
  studyTools:
    "voc-studyTools flex flex-wrap items-center justify-between gap-[14px] [margin:16px_0] [@media(max-width:680px)]:items-start",
  flipStage: "voc-flipStage relative w-full [perspective:1400px]",
  flipPeek:
    "voc-flipPeek absolute [inset:0] grid [place-content:center] p-[35px] [border:1px_solid_var(--glass-line)] [border-radius:var(--radius-xl)] [background:linear-gradient(160deg,_#fff,_var(--lavender-wash))] [box-shadow:var(--glass-shadow)] [opacity:0.65] [transform:scale(0.94)_translateY(12px)] pointer-events-none",
  flipCard:
    "voc-flipCard relative [z-index:1] w-full p-0 border-0 [border-radius:var(--radius-xl)] bg-transparent [color:var(--ink)] text-center [perspective:1400px] [&[data-flipped=true]_.voc-flipCardInner]:[transform:rotateY(180deg)] [&[data-flipped=true][data-fly=AGAIN]_.voc-flipCardInner]:[transform:translateX(-115%)_rotate(-12deg)_rotateY(180deg)] [&[data-flipped=true][data-fly=AGAIN]_.voc-flipCardInner]:[opacity:0] [&[data-flipped=true][data-fly=HARD]_.voc-flipCardInner]:[transform:translateY(85%)_rotateY(180deg)] [&[data-flipped=true][data-fly=HARD]_.voc-flipCardInner]:[opacity:0] [&[data-flipped=true][data-fly=GOOD]_.voc-flipCardInner]:[transform:translateX(115%)_rotate(12deg)_rotateY(180deg)] [&[data-flipped=true][data-fly=GOOD]_.voc-flipCardInner]:[opacity:0] [&:focus-visible]:[outline:3px_solid_var(--indigo)] [&:focus-visible]:[outline-offset:6px] [&_.voc-badges]:justify-center [@media(prefers-reduced-motion:reduce)]:[&[data-flipped=true][data-fly]_.voc-flipCardInner]:[transform:rotateY(180deg)]! [@media(prefers-reduced-motion:reduce)]:[&[data-flipped=true][data-fly]_.voc-flipCardInner]:[opacity:1]!",
  flipCardInner:
    "voc-flipCardInner grid [transform-style:preserve-3d] [transition:transform_650ms_var(--spring),_opacity_380ms_ease] [animation:cardIn_380ms_var(--ease)] [@media(prefers-reduced-motion:reduce)]:[transition:none]! [@media(prefers-reduced-motion:reduce)]:[animation:none]!",
  cardFace:
    "voc-cardFace [grid-area:1_/_1] flex flex-col items-center gap-[20px] min-w-0 min-h-[355px] p-[35px] [border:1px_solid_var(--glass-line)] [border-radius:var(--radius-xl)] [background:linear-gradient(160deg,_#fff,_var(--lavender-wash))] [box-shadow:var(--glass-shadow),_0_26px_44px_-26px_rgba(90,_84,_232,_0.45)] [backface-visibility:hidden] [-webkit-backface-visibility:hidden] [&[aria-hidden=true]]:pointer-events-none [@media(max-width:680px)]:min-h-[330px] [@media(max-width:680px)]:[padding:25px_20px]",
  cardBack:
    "voc-cardBack [background:linear-gradient(160deg,_#5a54e8,_#3933a8)] text-white [transform:rotateY(180deg)] [&_.voc-badge]:[background:rgba(255,_255,_255,_0.2)] [&_.voc-badge]:text-white [&_.voc-ipa]:[color:var(--lavender-line)] [&_.voc-cardEyebrow]:[color:var(--lavender-line)] [&_.voc-flipHint]:[color:var(--lavender-line)]",
  cardEyebrow:
    "voc-cardEyebrow [color:var(--indigo-deep)] text-[12px] font-extrabold [letter-spacing:0.15em]",
  lemma:
    "voc-lemma [margin-top:auto] [font-size:clamp(2.5rem,_5vw,_4.25rem)] font-black [line-height:1.15] wrap-anywhere",
  meaning:
    "voc-meaning [margin-top:auto] [color:var(--lime)] [font-size:clamp(1.625rem,_3vw,_2.375rem)] font-extrabold [line-height:1.35] wrap-anywhere",
  cardDefinition:
    "voc-cardDefinition max-w-[620px] [color:#e6e3ff] text-[15px] font-semibold [line-height:1.7]",
  cardExample:
    "voc-cardExample grid gap-[8px] [font-family:var(--font-serif),_Georgia,_serif] [font-size:1.1875rem] [font-style:italic] [line-height:1.6] [&_small]:[color:var(--lavender-line)] [&_small]:[font-family:var(--font-sans),_'Segoe_UI',_sans-serif] [&_small]:text-[14px] [&_small]:[font-style:normal] [&_small]:font-semibold [&_small]:[line-height:1.6]",
  flipHint:
    "voc-flipHint flex items-center gap-[8px] [margin-top:auto] [padding-top:10px] [color:var(--text-muted)] text-[13px] font-bold",
  ratings:
    "voc-ratings mt-[26px] [&>p]:mb-[14px] [&>p]:[color:var(--text-muted)] [&>p]:text-[14px] [&>p]:font-bold [&>p]:text-center",
  ratingButtons:
    "voc-ratingButtons grid [grid-template-columns:repeat(3,_minmax(0,_1fr))] gap-[12px] [@media(max-width:680px)]:gap-[8px]",
  rating:
    "voc-rating grid gap-[4px] min-h-[64px] [padding:12px_10px] [border:1.5px_solid_rgba(32,_34,_59,_0.12)] rounded-[22px] [color:var(--ink)] text-[15px] font-black [transition:transform_var(--dur-base)_var(--spring),_box-shadow_var(--dur-base)] [&_small]:[color:var(--text-muted)] [&_small]:text-[12px] [&_small]:font-semibold [&[data-rating=AGAIN]]:[background:var(--peach)] [&[data-rating=HARD]]:[background:var(--lavender)] [&[data-rating=GOOD]]:[background:var(--lime)] [&:disabled]:[opacity:0.45] [&:hover:not(:disabled)]:[transform:translateY(-3px)] [&:hover:not(:disabled)]:[box-shadow:0_14px_26px_-16px_rgba(32,_34,_59,_0.5)] [@media(max-width:680px)]:[padding:12px_5px] [@media(max-width:680px)]:text-[13px] [@media(prefers-reduced-motion:reduce)]:[transition:none]! [@media(prefers-reduced-motion:reduce)]:[animation:none]!",
  finished:
    "voc-finished grid [justify-items:center] [padding:36px_24px] [border:1px_solid_var(--glass-line)] [border-radius:var(--radius-xl)] [background:linear-gradient(135deg,_rgba(222,_219,_253,_0.85),_rgba(199,_242,_220,_0.7))] text-center [&>svg]:[margin:0_auto_16px] [&>svg]:[color:var(--indigo)] [&_h2]:m-0 [&_h2]:[font-size:1.75rem] [&_h2]:font-black",
  finishedMascot: "voc-finishedMascot w-[130px] mb-[6px]",
  summary:
    "voc-summary flex flex-wrap justify-center [gap:18px_36px] [margin:24px_0] [&_strong]:block [&_strong]:[font-size:1.875rem] [&_strong]:font-black [&_span]:[color:var(--text-muted)] [&_span]:text-[13px] [&_span]:font-bold",
  finishedActions:
    "voc-finishedActions flex flex-wrap justify-center gap-[10px]",
} as const;
