# **App Name**: ClaimFlow

## Core Features:

- Claim Analysis: Analyze the OCR text of medical claims to extract relevant information like ICD codes and claimed amounts.
- JSON Output: Generate a JSON output containing the extracted ICD codes, total claimed amount, claim status, approved amount, and reasoning.
- Insurance Rule Application: Apply predefined insurance rules (e.g., room rent limits, co-pays, coverage percentages) to determine the approved amount for the claim.
- Approval Decision: Decide on the approval or rejection of the claim based on the applied insurance rules and extracted information.
- User Authentication: Secure user accounts with login functionality.
- Claim History: Save every claim processed in the database, for historical retrieval. The LLM uses this tool to avoid repeatedly analyzing duplicate records.
- UI display of Claims: The claims should display on a page.

## Style Guidelines:

- Primary color: Soft blue (#A0D2EB) to evoke trust and calmness.
- Background color: Light gray (#F5F5F5) for a clean, professional look.
- Accent color: Warm orange (#FFB347) to highlight key actions and information. The hues evoke a sense of calm reliability.
- Body font: 'PT Sans', a modern, approachable sans-serif, used for all text.
- Use simple, clear icons to represent claim status, actions, and other key elements.
- Maintain a clean, well-organized layout with clear hierarchy to ensure easy navigation and readability.
- Incorporate subtle animations, such as smooth transitions and loading indicators, to enhance the user experience.