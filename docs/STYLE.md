# NammaFix UI and Content Style

## Product tone
NammaFix should feel:
- Trustworthy
- Calm
- Community-oriented
- Practical
- Inclusive
- Transparent about uncertainty

Avoid:
- Blaming residents or authorities.
- Alarmist language.
- Political persuasion.
- Claims that a complaint guarantees action.
- Fake urgency or gamified pressure.
- Presenting unverified reports as facts.

## Design principles
1. Make reporting simple and mobile-friendly.
2. Show the location and status clearly.
3. Prefer existing-issue confirmation when a likely duplicate is found.
4. Explain what a confirmation means.
5. Make status history visible.
6. Use clear empty, loading, error, and success states.
7. Keep the app usable without a map where possible (provide a list alternative).
8. Do not rely on color alone to communicate status.

## Suggested visual direction
These are design recommendations, not existing design-system facts:
- Use a clean civic-service layout.
- Use neutral backgrounds and restrained accent colors.
- Use cards for issue summaries, not for every small element.
- Use consistent spacing and readable typography.
- Use icons only when their meaning is clear; pair unfamiliar icons with text.
- Prioritize mobile layouts because residents may report issues outdoors.

Do not introduce a color palette, font, or component library as an existing project standard until it is implemented and documented in code.

## Issue card content
A compact issue card should show, when available:
- Issue title
- Category
- Approximate location (avoid exposing a private home address)
- Status
- Confirmation count
- Time since report
- A clear action: `View issue`, `Confirm issue`, or `Report a new issue`

Do not show a confirmation count as proof of official validation.

## Status labels
Use these labels consistently if they match the implemented status values:
- Reported
- Acknowledged
- In progress
- Resolved
- Reopened

Add a short explanatory tooltip or helper text where the meaning could be misunderstood. For example, “Reported” means a resident submitted it; it does not mean an authority has received it.

## Reporting form
Recommended fields:
- Issue category
- Short title
- Description
- Location (map pin or manual entry)
- Photo (optional, if upload is supported)

Guidelines:
- Mark required fields clearly.
- Explain why location is needed.
- Allow the user to review the location before submitting.
- Show validation errors beside the relevant field.
- Do not clear user-entered data after a recoverable error.
- Avoid collecting name, phone, or email unless needed for a verified feature.

## Confirmation action
Use action text such as:
- `I can confirm this issue`
- `This issue is still present`

Avoid:
- `Verify officially`
- `Guarantee resolution`
- `Vote this issue fixed`

The interface must explain that a resident confirmation is a community signal, not official confirmation.

## Resolution UX
When an issue is marked resolved:
- Show who or what source changed the status, if known and safe to display.
- Show the update timestamp.
- Allow a reopen/report-still-present action if supported.
- Do not call it “verified resolved” unless a defined verification step has occurred.

## Accessibility
- Use semantic headings and form labels.
- Ensure keyboard navigation and visible focus.
- Provide sufficient contrast.
- Use accessible names for icon-only controls.
- Avoid small tap targets.
- Include text labels alongside map markers where possible.
- Support reduced motion.
- Do not encode important information only in color or map position.

## Content patterns
### Success
`Your issue has been submitted. It is now visible in the community issue list.`

Use only after the database confirms the save.

### Duplicate suggestion
`A similar issue may already be reported nearby. Review it before creating a new report.`

### Confirmation success
`Your confirmation has been added. This helps the community understand whether the issue is still present.`

### Error
`We couldn't submit your report. Your details are still here—please try again.`

Use only if the form actually preserves the entered details.

### Empty state
`No issues found in this area yet. You can report a problem or try a wider search.`

### Unverified status
`Community-reported. This has not been confirmed by an official service.`

## Data honesty
- Label demo/seed records as sample data.
- Label simulated traffic as simulated.
- Show “last updated” when freshness matters.
- Do not show fabricated ratings, impact totals, user counts, or experiment outcomes.
- Do not imply that a map is complete or authoritative.
