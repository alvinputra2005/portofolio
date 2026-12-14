# SARASTRA project

Prepared on 13 December 2026 from the user's GEMASTIK XIX Smart City proposal, SARASTRA is a smart tourism concept for Karangasem combining destination discovery, itinerary planning, landslide-related access information, and cultural context. The proposal lists Putu Alvin Mahendra Putra as Workshop Warrior 6 team leader. The portfolio describes concept/prototype deliverables and proposed system capabilities without claiming measured routing performance or guaranteed disaster prediction. The year is 2026; dates inside the supplied UI are sample screen content, not asserted development dates.

The supplied screens are preserved as `public/images/projects/sarastra/home.png` and `planner.png`. Both remain in the editable mockup. Only its rendered cover is attached to the project gallery, so the public detail has no additional Documentation section. The local 960px `cover-logo-balanced-v2.webp` is matched to the original CMS upload hash in `src/data/bundled-media.json`, preserving replacement behavior.

The earlier temple option is [Pura Ulun Danu Bratan by Jack Merridew](https://commons.wikimedia.org/wiki/File:Pura_Ulun_Danu_Bratan-Bali.jpeg), released into the public domain, saved as `public/images/mockup/bali-temple.jpeg`. It illustrates Bali; it is not presented as a destination located in Karangasem. The editor's Header background selector includes Balinese temple alongside City and Sugarcane field. The white area uses the same dot pattern at 30% opacity as WaspadAI and the updated SobatNira.

The built-in imagegen tool prepared `public/images/projects/sarastra/logo.png` from the user's reference with transparency enabled and this prompt:

> Edit target: the SARASTRA logo supplied by the user. Extract only this exact logo onto a transparent background, preserving its shape and lettering faithfully. It has a dark muted blue Balinese floral/flame crest with a winding white S-shaped negative-space path, two small gold leaves on either side, two blue curled flourishes at the bottom, and the exact uppercase word SARASTRA below in widely spaced geometric blue letters (the A glyphs are triangular). Remove the off-white outer canvas and reduce excess margins. No redesign, extra elements, altered text, shadows, textures or new colors. Center the complete crest plus wordmark with modest padding.


The active header now uses `public/images/mockup/bali-penjor.png`, an illustrative background generated with the built-in imagegen tool from the user's penjor street reference. The active design now uses the WaspadAI blue accent (#0078C0) with photo opacity 15% and crop position 25, giving the penjor image a stronger blue tint; the photo control now permits up to 60%. Existing projects retain their saved values. The editor offers Bali street with penjor as a separate option. The published cover is regenerated from the saved mockup and cached as a local responsive preview.

Prompt (transparency disabled):

> Use case: photorealistic-natural. Create a wide photographic background for a Bali tourism portfolio mockup, based on the user's reference street photo. A narrow Balinese village street densely decorated with many tall curved bamboo penjor poles and hanging woven palm-leaf ornaments, tropical trees, traditional walls and stone gateways, glimpses of warm ceremonial fabrics, bright turquoise-blue sky and white clouds. Preserve the lively, richly detailed atmosphere and real-world scale of the reference. Wide panoramic composition roughly 3:1, viewpoint looking down the street, penjor arches filling the upper half and both sides, visually interesting across the full width. Keep hanging decorations recognizable in a shallow horizontal crop. Natural daylight, documentary photographic realism, no text, logos, watermarks or invented signage. This is an illustrative background, not a reconstruction of a named location.


The card and mockup now use `public/images/projects/sarastra/logo-mark.svg`, a native SVG crop of the original PNG emblem (viewBox 583 29 609 640). The full PNG is retained; the crop removes excess margins and the duplicate wordmark so the emblem fills the existing logo area. The brighter WaspadAI blue accent remains #0078C0, with the penjor photo reduced to 15% opacity for a stronger blue layer.


The final logo balance uses `logo-mark-balanced-v2.svg` with slightly more viewport padding, making the SARASTRA emblem about 15% smaller in its existing frame. SobatNira/Ukaisya uses a 60px card logo area and a 156?56 mockup logo frame for a modest enlargement.
