# Changelog

## 0.3.0 – Free building

- **Free build:** once you have a carpenter's workshop, build homes piece by piece: floors, log walls, window walls, door walls, roof tiles and balcony rails, each in the timber you choose. Pieces snap to the grid, walls stack into storeys, two roof tiles facing each other make a gable, and windows glow at night.
- Walls block the way and doors let you in; you stand on decks and porches. Pieces holding others up stay put until what rests on them is gone. Taking a piece down returns its materials.
- A whole free-built house is drawn as a few merged meshes, so it costs a handful of draw calls however big it gets.
- Placement bar: switch piece and timber without leaving build mode; it stays open so you can build course after course. Compact on phones.
- Fixes: walking towards a spot you can't reach no longer loops; the guide's ring no longer shows through trees; unlocking free build shows one banner, not six.
- **Saves:** format version 4 (adds free-build pieces). Older saves migrate automatically.
- Tests: 39 (new: snapping, storeys and support, doors and walls for walking, removal and refunds, keeping tiles clear, save and migration).

## 0.2.0 – Guidance, timber quality and a faster forest

- **Onboarding:** the first goals are now guided in the world instead of in text. A soft shaft of light marks the nearest pine, the dock button you need breathes gently, and the right card, recipe or seed is highlighted. Hints follow the Suggested goals setting and respect reduced motion.
- **Timber quality:** every fell is graded Common, Fine or Exquisite from clean strikes and tree age. Graded timber is set aside and makes the next building of that wood richer in colour; Exquisite buildings catch the light. The journal has a new Timber quality section. Yields are unchanged.
- **Performance:** trees are drawn as instanced batches and static building parts are merged, cutting draw calls in the starting view from 683 to 202.
- **Saves:** format version 3 (adds the timber store). Older saves migrate automatically.
- Tests: 32 (new: guidance, grading, building grade use and refund, v2 → v3 migration).

## 0.1.0 – First playable vertical slice

- Everwood Vale: procedural terrain on a composed layout, stream, lake, misty grove, six landmarks.
- Five living tree species (15 defined), growth, natural regeneration, stumps, ancient trees.
- Tactile felling with timing-based clean strikes; three tools.
- Five stations, 33 recipes, 18 buildings with material-dependent looks, 5 masterworks.
- Day/night, seasons, weather, wildlife, procedural soundscape and music, ASMR mode.
- Journal, mastery, suggested goals, photo mode, favourite places.
- Versioned saves with backup, offline growth, export/import.
- 26 automated tests including a full scripted playthrough.
