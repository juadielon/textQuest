# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Players use textQuest in a modern browser to enter one authored crime mystery,
read reactive prose and solve the case through typed commands. They may also
resume a local save later.

## Product Purpose

textQuest makes a deterministic, authored investigation available without a
game server, account or runtime LLM. Success means a blind player can understand
the opening, investigate from discovered facts and reach a fair conclusion.

## Positioning

The player types natural investigation intentions into a complete authored
world. Progress, Conversations, Hints and saves all use the same deterministic
state, while hidden story facts remain withheld.

## Operating Context

The current release contains one private-story catalogue entry. Play happens in
the browser and saves stay in that browser. The story card, current scene,
response history and command field form the main reading path. Evidence,
inventory, map, save and recovery controls support play without solving the case
for the player.

## Capabilities and Constraints

- One selectable story is always presented before play.
- Story metadata is spoiler-safe: title, description, Crime mystery and
  qualitative Standard length.
- Commands, evidence, Conversations, Hints, undo, recovery, saves and Endings
  share one state model.
- Genre, duration, random-start, public share-word and shared-link controls are
  not part of the product.
- Public screenshots, fixtures and copy must not expose hidden story data.
- Project tools and checks run only in Docker.

## Brand Commitments

The product name is **textQuest**. Product copy uses simple, natural Australian
English. The interface is an Experience: the story leads and controls recede.
There is no runtime AI authoring, generic dashboard, neon terminal, card grid or
theory-teaching interface.

## Evidence on Hand

The approved one-story contract is in
`docs/specs/one-story-crime-mystery.md`. The current authored metadata and story
are held in the private catalogue. Existing deterministic tests cover the story,
parser, proof, saves and browser flows. No public visual assets or completed
screen-reader audit are available; neither should be invented.

## Product Principles

1. Let the scene and player action lead every screen.
2. Keep support available without assigning importance to evidence.
3. Make failures, saves and recovery plain and recoverable.
4. Preserve the same authored world across play, undo, replay and resume.
5. Withhold every undiscovered or private story detail.

## Accessibility & Inclusion

Keyboard controls, visible focus, labelled inputs and controls, polite
announcements, robust narrow layouts and readable contrast are release
requirements. A real screen-reader check remains unfinished.
