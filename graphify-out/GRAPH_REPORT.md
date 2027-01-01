# Graph Report - C:\Users\vivek\graphify-workspace\Maal-Mangao  (2027-01-01)

## Corpus Check
- 34 files · ~53,863 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 280 nodes · 503 edges · 11 communities
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 22 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Agent|Agent]]
- [[_COMMUNITY_Shop Storage|Shop Storage]]
- [[_COMMUNITY_Demo View|Demo View]]
- [[_COMMUNITY_React PWA Client (Vite +|React PWA Client (Vite +]]
- [[_COMMUNITY_Dependencies|Dependencies]]
- [[_COMMUNITY_Auth|Auth]]
- [[_COMMUNITY_Speech Provider|Speech Provider]]
- [[_COMMUNITY_Compiler Options|Compiler Options]]
- [[_COMMUNITY_Audio Recorder|Audio Recorder]]
- [[_COMMUNITY_Maal Mangao Brand Icon Glyph|Maal Mangao Brand Icon Glyph]]

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 16 edges
2. `ShopSettings` - 11 edges
3. `startServer()` - 10 edges
4. `normalizeItemName()` - 10 edges
5. `runAgentTurn()` - 9 edges
6. `findFuzzyMatches()` - 9 edges
7. `LanguageCode` - 9 edges
8. `StockItem` - 9 edges
9. `scripts` - 8 edges
10. `MicrophoneRecorder` - 8 edges

## Surprising Connections (you probably didn't know these)
- `Maal Mangao Meta Description` --semantically_similar_to--> `Voice-First Stock-Notes PWA`  [INFERRED] [semantically similar]
  index.html → README.md
- `#D9480F Theme Color` --semantically_similar_to--> `Warm Cream & Saffron Design Tokens`  [INFERRED] [semantically similar]
  index.html → README.md
- `#root Mount Point` --conceptually_related_to--> `React PWA Client (Vite + Tailwind CSS v4)`  [INFERRED]
  index.html → README.md
- `Maal-Mangao App Icon (SVG)` --conceptually_related_to--> `Indian Kirana (Neighborhood Grocery) Store Theme`  [INFERRED]
  public/icon.svg → src/assets/images/kirana_shop_hero_1795850587490.jpg
- `Kirana Shop Hero Illustration` --conceptually_related_to--> `Maal-Mangao Brand Icon Glyph (terracotta rounded tile, cream card, smiling bag/storefront motif)`  [INFERRED]
  src/assets/images/kirana_shop_hero_1795850587490.jpg → public/icon.svg

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Voice-to-WhatsApp Restock Order Flow** — maal_mangao_readme_media_recorder, maal_mangao_readme_transcribeaudiowithgemini, maal_mangao_readme_gemini_function_calling_agent, maal_mangao_readme_evening_summary, maal_mangao_readme_whatsapp_restock_order, maal_mangao_readme_whatsapp_deep_link [EXTRACTED 1.00]
- **Brand & Variety Guard Mechanism** — maal_mangao_readme_brand_variety_preservation, maal_mangao_readme_kirana_catalog, maal_mangao_readme_findfuzzymatches, maal_mangao_readme_resolvespecificitemname [EXTRACTED 1.00]
- **PWA Document Shell & Mobile-First Setup** — maal_mangao_index_pwa_meta_tags, maal_mangao_index_theme_color, maal_mangao_index_font_links, maal_mangao_index_root_mount, maal_mangao_index_main_script, maal_mangao_readme_pwa_offline [INFERRED 0.85]
- **Maal-Mangao App/Brand Icon Asset Set (SVG source and raster PWA/Apple variants)** — public_icon, public_apple_touch_icon, public_pwa_192x192, public_pwa_512x512, public_pwa_maskable_512x512, public_brand_icon_glyph [INFERRED 0.95]
- **Kirana Shop Visual Identity (warm terracotta palette shared by app icon and hero illustration)** — public_brand_icon_glyph, images_kirana_shop_hero_1795850587490, images_kirana_store_concept [INFERRED 0.75]

## Communities (11 total, 0 thin omitted)

### Community 0 - "Agent"
Cohesion: 0.09
Nodes (41): AGENT_TOOLS, ALLOWED_LANGUAGES, AudioTranscriber, buildTurnPrompt(), buildWhatsAppUrl(), defaultModelCaller(), detectResponseLanguage(), executeToolCall() (+33 more)

### Community 1 - "Shop Storage"
Cohesion: 0.09
Nodes (31): AuthStatusInfo, AuthSuccessPayload, AuthTab, LoginView(), LoginViewProps, PWAInstallButton(), useOnlineStatus(), BeforeInstallPromptEvent (+23 more)

### Community 2 - "Demo View"
Cohesion: 0.11
Nodes (27): ClarificationModal(), ClarificationModalProps, DEMO_SENTENCES, DemoView(), DemoViewProps, INITIAL_DEMO_SETTINGS, LANGUAGES, LANGUAGE_OPTIONS (+19 more)

### Community 3 - "React PWA Client (Vite +"
Cohesion: 0.08
Nodes (36): Inter & Noto Sans Kannada Font Links, /src/main.tsx Entry Script, Maal Mangao Meta Description, PWA Meta Tags, #root Mount Point, #D9480F Theme Color, Agent Orchestrator (src/server/agent.ts), POST /api/agent (+28 more)

### Community 4 - "Dependencies"
Cohesion: 0.06
Nodes (35): dependencies, dotenv, express, @google/genai, lucide-react, motion, react, react-dom (+27 more)

### Community 5 - "Auth"
Cohesion: 0.14
Nodes (25): authAttempts, AuthRole, AuthSession, checkAuthRateLimit(), claimShopPasscode(), createDemoSession(), DATA_DIR, getAuthStatus() (+17 more)

### Community 6 - "Speech Provider"
Cohesion: 0.15
Nodes (11): LanguageCode, SarvamSpeechProvider, BrowserSpeechRecognition, BrowserSpeechRecognitionAlternative, BrowserSpeechRecognitionEvent, BrowserSpeechRecognitionResult, getSpeechConstructor(), SpeechCallbacks (+3 more)

### Community 7 - "Compiler Options"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, allowJs, experimentalDecorators, isolatedModules, jsx, lib, module (+10 more)

### Community 8 - "Audio Recorder"
Cohesion: 0.33
Nodes (6): blobToBase64(), isAudioRecordingSupported(), MicrophoneRecorder, normalizeMimeType(), pickSupportedMimeType(), RecordedAudio

### Community 9 - "Maal Mangao Brand Icon Glyph"
Cohesion: 0.43
Nodes (8): Kirana Shop Hero Illustration, Indian Kirana (Neighborhood Grocery) Store Theme, Apple Touch Icon (180x180 PNG), Maal-Mangao Brand Icon Glyph (terracotta rounded tile, cream card, smiling bag/storefront motif), Maal-Mangao App Icon (SVG), PWA Icon 192x192 (PNG), PWA Icon 512x512 (PNG), PWA Maskable Icon 512x512 (PNG)

## Knowledge Gaps
- **97 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+92 more)
  These have ≤1 connection - possible missing edges or undocumented components.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `LanguageCode` connect `Speech Provider` to `Agent`, `Shop Storage`, `Demo View`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Why does `AgentRequest` connect `Demo View` to `Agent`, `Shop Storage`, `Auth`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Why does `MicrophoneRecorder` connect `Audio Recorder` to `Shop Storage`, `Demo View`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _98 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Agent` be split into smaller, more focused modules?**
  _Cohesion score 0.08985200845665962 - nodes in this community are weakly interconnected._
- **Should `Shop Storage` be split into smaller, more focused modules?**
  _Cohesion score 0.08906882591093117 - nodes in this community are weakly interconnected._
- **Should `Demo View` be split into smaller, more focused modules?**
  _Cohesion score 0.10634920634920635 - nodes in this community are weakly interconnected._