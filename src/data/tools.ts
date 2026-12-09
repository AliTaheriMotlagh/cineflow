import type { Tool, ToolCategory, Pricing } from './types';
import { b, type L } from './types';

export const TOOL_CATEGORIES: { id: ToolCategory; label: L; icon: string }[] = [
  { id: 'writing', label: b('Screenwriting', 'فیلمنامه‌نویسی'), icon: 'PenLine' },
  { id: 'planning', label: b('Planning & scheduling', 'برنامه‌ریزی'), icon: 'CalendarRange' },
  { id: 'previs', label: b('Storyboard & previs', 'استوری‌بورد و پیش‌تجسم'), icon: 'Frame' },
  { id: 'camera', label: b('Camera & on-set apps', 'دوربین و اپ‌های صحنه'), icon: 'Camera' },
  { id: 'lighting', label: b('Lighting', 'نورپردازی'), icon: 'Lightbulb' },
  { id: 'sound', label: b('Sound', 'صدا'), icon: 'Mic' },
  { id: 'editing', label: b('Editing', 'تدوین'), icon: 'Scissors' },
  { id: 'color', label: b('Color', 'اصلاح رنگ'), icon: 'Palette' },
  { id: 'vfx', label: b('VFX & motion', 'جلوه‌های ویژه'), icon: 'Sparkles' },
  { id: 'music', label: b('Music', 'موسیقی'), icon: 'Music' },
  { id: 'ai', label: b('AI tools', 'ابزارهای هوش مصنوعی'), icon: 'Bot' },
  { id: 'collab', label: b('Collaboration', 'همکاری تیمی'), icon: 'Users' },
  { id: 'distribution', label: b('Festivals & distribution', 'جشنواره و پخش'), icon: 'Send' },
  { id: 'gear', label: b('Gear (cameras, lights, audio)', 'تجهیزات'), icon: 'Package' },
];

type Row = [id: string, name: string, category: ToolCategory, pricing: Pricing, platforms: string, desc: string, url: string, flags?: string];
// flags: i = Iran-friendly (free/offline/no international payment needed), a = AI-powered
const ROWS: Row[] = [
  // Screenwriting
  ['writersolo', 'WriterSolo', 'writing', 'free', 'Win/Mac/Linux', 'Free, full-featured screenwriting app from WriterDuet, works offline.', 'https://writersolo.com', 'i'],
  ['kit-scenarist', 'KIT Scenarist / Starc', 'writing', 'freemium', 'Win/Mac/Linux', 'Screenwriting with research boards and cards; good right-to-left (Persian) support.', 'https://starc.app', 'i'],
  ['trelby', 'Trelby', 'writing', 'open-source', 'Win/Linux', 'Open-source, lightweight screenplay editor.', 'https://www.trelby.org', 'i'],
  ['final-draft', 'Final Draft', 'writing', 'paid', 'Win/Mac/iOS', 'Industry-standard screenwriting software.', 'https://www.finaldraft.com'],
  ['fade-in', 'Fade In', 'writing', 'paid', 'Win/Mac/Linux/mobile', 'Professional screenwriting at a fair one-time price.', 'https://www.fadeinpro.com'],
  ['highland', 'Highland 2', 'writing', 'freemium', 'Mac', 'Distraction-free Fountain-based writing by John August.', 'https://www.highland2.app'],
  ['celtx', 'Celtx', 'writing', 'freemium', 'Web', 'Script, breakdown, storyboard and scheduling in the browser.', 'https://www.celtx.com'],
  // Planning
  ['studiobinder', 'StudioBinder', 'planning', 'freemium', 'Web', 'Shot lists, breakdowns, call sheets and schedules; huge free learning blog.', 'https://www.studiobinder.com'],
  ['movie-magic', 'Movie Magic Scheduling', 'planning', 'paid', 'Win/Mac', 'Classic industry scheduling software (stripboards, DOODs).', 'https://www.ep.com/movie-magic-scheduling/'],
  ['movie-magic-budgeting', 'Movie Magic Budgeting', 'planning', 'paid', 'Win/Mac', 'Industry-standard film budgeting.', 'https://www.ep.com/movie-magic-budgeting/'],
  ['google-sheets', 'Google Sheets / LibreOffice Calc', 'planning', 'free', 'Web/Desktop', 'Spreadsheets for budgets and trackers; LibreOffice works fully offline.', 'https://www.libreoffice.org', 'i'],
  ['google-calendar', 'Google Calendar', 'planning', 'free', 'Web/mobile', 'Shared production calendars.', 'https://calendar.google.com'],
  ['notion', 'Notion', 'planning', 'freemium', 'Web/Desktop', 'Production wiki, databases and task boards.', 'https://www.notion.so'],
  ['milanote', 'Milanote', 'planning', 'freemium', 'Web', 'Visual boards for mood boards and story planning.', 'https://milanote.com'],
  ['google-docs', 'Google Docs / LibreOffice Writer', 'planning', 'free', 'Web/Desktop', 'Contracts, call sheets and notes.', 'https://www.libreoffice.org', 'i'],
  ['docusign', 'DocuSign / Dropbox Sign', 'planning', 'freemium', 'Web', 'E-signatures for deal memos and releases.', 'https://www.docusign.com'],
  ['gamma', 'Gamma', 'planning', 'freemium', 'Web', 'AI-assisted pitch decks and presentations.', 'https://gamma.app', 'a'],
  ['canva', 'Canva', 'planning', 'freemium', 'Web/mobile', 'Pitch decks, posters and social graphics.', 'https://www.canva.com'],
  // Previs
  ['storyboarder', 'Storyboarder', 'previs', 'open-source', 'Win/Mac/Linux', 'Free, fast storyboarding by Wonder Unit; offline.', 'https://wonderunit.com/storyboarder/', 'i'],
  ['boords', 'Boords', 'previs', 'paid', 'Web', 'Collaborative storyboards and animatics.', 'https://boords.com'],
  ['shot-designer', 'Shot Designer', 'previs', 'freemium', 'Win/Mac/iOS/Android', 'Overhead blocking diagrams with camera and actor moves.', 'https://www.hollywoodcamerawork.com/shot-designer.html'],
  ['shotdeck', 'ShotDeck', 'previs', 'paid', 'Web', 'Searchable library of film stills for references and lookbooks.', 'https://shotdeck.com'],
  ['pinterest', 'Pinterest', 'previs', 'free', 'Web/mobile', 'Quick mood boards and visual references.', 'https://www.pinterest.com'],
  ['blender', 'Blender', 'previs', 'open-source', 'Win/Mac/Linux', 'Free 3D suite: previs, set design, animation and VFX.', 'https://www.blender.org', 'i'],
  ['cine-tracer', 'Cine Tracer', 'previs', 'paid', 'Win', 'Real-time cinematography simulator for lighting and previs.', 'https://www.cinetracer.com'],
  ['sketchup', 'SketchUp', 'previs', 'freemium', 'Web/Win/Mac', 'Quick 3D models of sets for production design.', 'https://www.sketchup.com'],
  // Camera apps
  ['blackmagic-camera', 'Blackmagic Camera app', 'camera', 'free', 'iOS/Android', 'Free pro camera controls for phones: log, false colour, timecode.', 'https://www.blackmagicdesign.com/products/blackmagiccamera', 'i'],
  ['artemis', 'Artemis Pro', 'camera', 'paid', 'iOS/Android', 'Director\'s viewfinder: preview lenses and sensors on your phone.', 'https://chemicalwedding.tv/artemis-pro/'],
  ['pcam', 'pCAM Film+Digital', 'camera', 'paid', 'iOS/Android', 'Depth of field, field of view and exposure calculators.', 'https://www.davideubank.com'],
  ['sun-seeker', 'Sun Seeker', 'camera', 'paid', 'iOS/Android', 'Sun path in AR — plan golden hour and shadows on a scout.', 'https://ozpda.com'],
  ['google-earth', 'Google Earth', 'camera', 'free', 'Web/Desktop', 'Virtual location scouting and sun angles.', 'https://earth.google.com', 'i'],
  ['slate-app', 'Digital slate apps (e.g. MovieSlate)', 'camera', 'freemium', 'iOS/Android', 'Clapperboard, shot logging and timecode on a tablet.', 'https://movieslate.com'],
  ['scriptation', 'Scriptation', 'camera', 'freemium', 'iPad', 'PDF script annotation for script supervisors and departments.', 'https://scriptation.com'],
  ['hedge', 'Hedge / OffShoot', 'camera', 'paid', 'Win/Mac', 'Checksum-verified card offloads for DITs.', 'https://hedge.video'],
  ['shotput', 'ShotPut Pro', 'camera', 'paid', 'Win/Mac', 'Industry-standard verified offload software.', 'https://www.imagineproducts.com'],
  // Lighting (gear brands)
  ['aputure', 'Aputure / Amaran LEDs', 'lighting', 'paid', 'Gear', 'Popular LED fixtures from tiny to 1200W; app control.', 'https://www.aputure.com'],
  ['godox', 'Godox / Nanlite', 'lighting', 'paid', 'Gear', 'Affordable LEDs widely available in Iran, Turkey and Asia.', 'https://www.nanlite.com', 'i'],
  // Sound
  ['zoom-f6', 'Zoom F3/F6 recorders', 'sound', 'paid', 'Gear', '32-bit float recorders — nearly impossible to clip.', 'https://zoomcorp.com'],
  ['rode-ntg', 'Rode NTG / Sennheiser MKH 416', 'sound', 'paid', 'Gear', 'Shotgun microphones for boom work.', 'https://rode.com'],
  ['deity', 'Deity / Rode wireless lavs', 'sound', 'paid', 'Gear', 'Wireless lavalier systems with onboard recording.', 'https://www.deitymic.com'],
  ['audacity', 'Audacity', 'sound', 'open-source', 'Win/Mac/Linux', 'Free audio editor for quick cleanup and recording.', 'https://www.audacityteam.org', 'i'],
  ['reaper', 'Reaper', 'sound', 'paid', 'Win/Mac/Linux', 'Powerful, very affordable DAW for sound design and mixing.', 'https://www.reaper.fm', 'i'],
  ['protools', 'Avid Pro Tools', 'sound', 'paid', 'Win/Mac', 'The industry standard for film sound post.', 'https://www.avid.com/pro-tools'],
  ['fairlight', 'Fairlight (in DaVinci Resolve)', 'sound', 'free', 'Win/Mac/Linux', 'Full audio post page inside free Resolve.', 'https://www.blackmagicdesign.com/products/davinciresolve/fairlight', 'i'],
  ['izotope-rx', 'iZotope RX', 'sound', 'paid', 'Win/Mac', 'Best-in-class dialogue repair and noise reduction.', 'https://www.izotope.com'],
  // Editing
  ['davinci-resolve', 'DaVinci Resolve', 'editing', 'freemium', 'Win/Mac/Linux', 'Free professional edit, color, VFX (Fusion) and audio (Fairlight) in one app.', 'https://www.blackmagicdesign.com/products/davinciresolve', 'i'],
  ['premiere', 'Adobe Premiere Pro', 'editing', 'paid', 'Win/Mac', 'Popular NLE integrated with After Effects and Audition.', 'https://www.adobe.com/products/premiere.html'],
  ['avid', 'Avid Media Composer', 'editing', 'paid', 'Win/Mac', 'Feature-film and TV editing standard.', 'https://www.avid.com/media-composer'],
  ['final-cut', 'Final Cut Pro', 'editing', 'paid', 'Mac/iPad', 'Fast magnetic-timeline editor, one-time purchase.', 'https://www.apple.com/final-cut-pro/'],
  ['kdenlive', 'Kdenlive', 'editing', 'open-source', 'Win/Mac/Linux', 'Open-source, capable multi-track editor.', 'https://kdenlive.org', 'i'],
  ['shotcut', 'Shotcut', 'editing', 'open-source', 'Win/Mac/Linux', 'Open-source editor with wide format support.', 'https://shotcut.org', 'i'],
  ['capcut', 'CapCut', 'editing', 'freemium', 'Web/Desktop/mobile', 'Quick social edits, captions and teasers.', 'https://www.capcut.com'],
  ['handbrake', 'HandBrake', 'editing', 'open-source', 'Win/Mac/Linux', 'Free video transcoder for screeners.', 'https://handbrake.fr', 'i'],
  ['subtitle-edit', 'Subtitle Edit', 'editing', 'open-source', 'Win/Linux', 'Create and sync subtitles; supports Persian RTL.', 'https://www.nikse.dk/subtitleedit', 'i'],
  ['dcp-o-matic', 'DCP-o-matic', 'editing', 'open-source', 'Win/Mac/Linux', 'Free tool to make cinema DCPs.', 'https://dcpomatic.com', 'i'],
  // Color
  ['baselight', 'Baselight', 'color', 'paid', 'Linux/Mac', 'High-end grading system used on major features.', 'https://www.filmlight.ltd.uk'],
  // VFX
  ['fusion', 'Fusion (in DaVinci Resolve)', 'vfx', 'free', 'Win/Mac/Linux', 'Node-based compositing inside Resolve.', 'https://www.blackmagicdesign.com/products/fusion', 'i'],
  ['after-effects', 'Adobe After Effects', 'vfx', 'paid', 'Win/Mac', 'Motion graphics, titles and compositing.', 'https://www.adobe.com/products/aftereffects.html'],
  ['nuke', 'Foundry Nuke', 'vfx', 'paid', 'Win/Mac/Linux', 'High-end compositing (free non-commercial edition).', 'https://www.foundry.com/products/nuke'],
  ['natron', 'Natron', 'vfx', 'open-source', 'Win/Mac/Linux', 'Open-source node compositor.', 'https://natrongithub.github.io', 'i'],
  ['photopea', 'Photopea', 'vfx', 'free', 'Web', 'Free browser photo editor for posters and stills (PSD compatible).', 'https://www.photopea.com', 'i'],
  // Music
  ['musescore', 'MuseScore', 'music', 'open-source', 'Win/Mac/Linux', 'Free notation software for composers.', 'https://musescore.org', 'i'],
  ['logic', 'Logic Pro', 'music', 'paid', 'Mac', 'Composing and scoring to picture.', 'https://www.apple.com/logic-pro/'],
  ['ableton', 'Ableton Live', 'music', 'paid', 'Win/Mac', 'Electronic scoring and sound design.', 'https://www.ableton.com'],
  ['musicbed', 'Musicbed', 'music', 'paid', 'Web', 'Licensed music for film with clear rights.', 'https://www.musicbed.com'],
  ['artlist', 'Artlist', 'music', 'paid', 'Web', 'Subscription music and SFX with universal license.', 'https://artlist.io'],
  // AI
  ['claude', 'Claude', 'ai', 'freemium', 'Web/Desktop/API', 'Writing partner: loglines, script notes, breakdowns, schedules, budgets (built into CineFlow).', 'https://claude.ai', 'a'],
  ['runway', 'Runway', 'ai', 'freemium', 'Web', 'AI video generation, rotoscoping, inpainting and previs.', 'https://runwayml.com', 'a'],
  ['veo', 'Google Veo / Flow', 'ai', 'paid', 'Web', 'Text-to-video generation for previs and concept shots.', 'https://deepmind.google/models/veo/', 'a'],
  ['sora', 'OpenAI Sora', 'ai', 'paid', 'Web/mobile', 'Text-to-video generation.', 'https://openai.com/sora', 'a'],
  ['kling', 'Kling AI', 'ai', 'freemium', 'Web', 'AI video generation with motion control.', 'https://klingai.com', 'a'],
  ['midjourney', 'Midjourney', 'ai', 'paid', 'Web', 'Concept art, mood frames and storyboard images.', 'https://www.midjourney.com', 'a'],
  ['firefly', 'Adobe Firefly', 'ai', 'freemium', 'Web', 'Commercially safe image and video generation, generative fill.', 'https://firefly.adobe.com', 'a'],
  ['elevenlabs', 'ElevenLabs', 'ai', 'freemium', 'Web', 'AI voices for temp VO, dubbing and translation.', 'https://elevenlabs.io', 'a'],
  ['suno', 'Suno', 'ai', 'freemium', 'Web', 'AI music generation for temp tracks and demos.', 'https://suno.com', 'a'],
  ['descript', 'Descript', 'ai', 'freemium', 'Win/Mac', 'Edit video by editing text; AI transcription and Overdub.', 'https://www.descript.com', 'a'],
  ['topaz', 'Topaz Video AI', 'ai', 'paid', 'Win/Mac', 'AI upscaling, denoise and frame interpolation.', 'https://www.topazlabs.com', 'a'],
  ['whisper', 'Whisper (open-source)', 'ai', 'open-source', 'Win/Mac/Linux', 'Offline speech-to-text for transcripts and subtitles, including Persian.', 'https://github.com/openai/whisper', 'ia'],
  // Collaboration
  ['frameio', 'Frame.io', 'collab', 'freemium', 'Web', 'Frame-accurate review and approval of cuts.', 'https://frame.io'],
  ['whatsapp', 'WhatsApp / Telegram groups', 'collab', 'free', 'Mobile/Desktop', 'Department chats and quick call-time updates.', 'https://telegram.org', 'i'],
  ['backstage', 'Backstage', 'collab', 'freemium', 'Web', 'Casting calls and crew jobs (US/UK).', 'https://www.backstage.com'],
  ['spotlight', 'Spotlight', 'collab', 'paid', 'Web', 'UK\'s leading casting directory.', 'https://www.spotlight.com'],
  ['castingnetworks', 'Casting Networks', 'collab', 'freemium', 'Web', 'Casting platform used by agencies worldwide.', 'https://www.castingnetworks.com'],
  ['instagram', 'Instagram', 'collab', 'free', 'Mobile', 'Casting pages, crew discovery and audience building.', 'https://www.instagram.com'],
  ['mandy', 'Mandy', 'collab', 'freemium', 'Web', 'Crew and cast job network.', 'https://www.mandy.com'],
  ['staffmeup', 'ProductionHUB / StaffMeUp', 'collab', 'freemium', 'Web', 'Production crew job boards.', 'https://www.productionhub.com'],
  ['linkedin', 'LinkedIn', 'collab', 'free', 'Web', 'Find producers, post houses and companies.', 'https://www.linkedin.com'],
  // Distribution
  ['filmfreeway', 'FilmFreeway', 'distribution', 'free', 'Web', 'Submit to thousands of festivals worldwide.', 'https://filmfreeway.com'],
  ['festhome', 'Festhome', 'distribution', 'freemium', 'Web', 'Festival submission platform popular in Europe and Latin America.', 'https://festhome.com'],
  ['shortfilmdepot', 'Short Film Depot', 'distribution', 'freemium', 'Web', 'European short film festival submissions (e.g. Clermont-Ferrand).', 'https://www.shortfilmdepot.com'],
  ['filmhub', 'Filmhub', 'distribution', 'free', 'Web', 'Aggregator delivering films to streaming platforms for a revenue share.', 'https://filmhub.com'],
  ['vimeo-ott', 'Vimeo (On Demand / OTT)', 'distribution', 'freemium', 'Web', 'Private screeners and self-distribution.', 'https://vimeo.com'],
  ['youtube', 'YouTube', 'distribution', 'free', 'Web', 'Global free distribution, trailers and audience building.', 'https://www.youtube.com'],
  ['filimo', 'Filimo', 'distribution', 'paid', 'Web/mobile (Iran)', 'Major Iranian SVOD platform for films and series.', 'https://www.filimo.com', 'i'],
  ['namava', 'Namava', 'distribution', 'paid', 'Web/mobile (Iran)', 'Iranian streaming platform and original series producer.', 'https://www.namava.ir', 'i'],
  ['aparat', 'Aparat', 'distribution', 'free', 'Web (Iran)', 'Iran\'s largest video sharing platform; ideal for shorts and trailers.', 'https://www.aparat.com', 'i'],
  // Gear tiers
  ['g-phone', 'Smartphone + Blackmagic Camera app', 'gear', 'free', 'Entry', 'Shoot in log at 24fps with ND filter and gimbal — a real starting kit.', 'https://www.blackmagicdesign.com/products/blackmagiccamera', 'i'],
  ['g-bmpcc', 'Blackmagic Pocket 6K / Cinema Camera', 'gear', 'paid', 'Indie', 'Cinematic RAW on a low budget; comes with Resolve Studio.', 'https://www.blackmagicdesign.com/products/blackmagicpocketcinemacamera'],
  ['g-fx3', 'Sony FX3 / FX30', 'gear', 'paid', 'Indie/Pro', 'Compact full-frame / S35 cinema cameras, superb low light.', 'https://electronics.sony.com'],
  ['g-c70', 'Canon EOS C70 / C80', 'gear', 'paid', 'Pro', 'Dual-gain sensor, great skin tones, built-in NDs.', 'https://www.usa.canon.com'],
  ['g-komodo', 'RED Komodo-X', 'gear', 'paid', 'Pro', 'Global shutter RED in a tiny body.', 'https://www.red.com'],
  ['g-alexa', 'ARRI Alexa 35 / Mini LF', 'gear', 'paid', 'High-end', 'The feature-film standard (usually rented).', 'https://www.arri.com'],
  ['g-gimbal', 'DJI RS gimbals & Ronin', 'gear', 'paid', 'All levels', 'Stabilised movement without dolly track.', 'https://www.dji.com'],
  ['g-lenses', 'Sigma / DZOFilm / Laowa cine lenses', 'gear', 'paid', 'Indie/Pro', 'Affordable cine primes and zooms.', 'https://www.dzofilm.com'],
];

export const TOOLS: Tool[] = ROWS.map(([id, name, category, pricing, platforms, desc, url, flags = '']) => ({
  id, name, category, pricing, platforms, desc, url, iranFriendly: flags.includes('i') || pricing === 'open-source', ai: flags.includes('a'),
}));

export const TOOL_BY_ID = new Map(TOOLS.map((t) => [t.id, t]));
