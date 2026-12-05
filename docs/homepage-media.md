# Homepage travel edit

These three stock clips are editorial travel imagery. They are presented separately from the written customer reviews and have no attributed endorsements or testimonial voiceover.

| Local asset | Source | Creator |
| --- | --- | --- |
| `/videos/shared-discoveries.mp4` | [A man and a woman talking while looking at a camera](https://www.pexels.com/video/a-man-and-a-woman-talking-while-looking-at-a-camera-7823347/) | George Pak |
| `/videos/good-company.mp4` | [Group of friends having a conversation](https://www.pexels.com/video/group-of-friends-having-a-conversation-9808505/) | Mikhail Nilov |
| `/videos/a-different-perspective.mp4` | [Man and woman talking outdoors](https://www.pexels.com/video/man-and-woman-talking-outdoors-7963143/) | Felicity Tai |

Source: Pexels, downloaded October 25, 2026. [Pexels license](https://www.pexels.com/license/).

The clips are stored locally as 10-second, 648 × 864 H.264 MP4 files, with silent looping previews and WebP posters. No third-party video embed or cookie-dependent player is needed. Offscreen previews pause, reduced-motion users see a manually scrollable row, and viewers can pause the moving row or open a clip in the native-controls player.

## Updating the content

The three video records are in `components/storefront/travel-video-stories.tsx`. Each contains a local video path, poster path, title, category, and accessible description. Replace those records and their files when customer-authorized footage is available. Keep stock imagery separate from customer names and endorsements.

Written reviews are the three existing storefront reviews, centralized in `lib/testimonials.ts`. The spotlight and review wall reuse that content; no additional customer identities or reviews have been invented.
