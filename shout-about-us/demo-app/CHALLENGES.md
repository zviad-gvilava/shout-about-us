# Building the review inbox: challenges and how we solved them

This page covers problems we ran into while **building** the demo app.
Each item says what happened, why it mattered, and what we did.

Problems on the vendor's side are listed in the assessment:
[Findings from the demo app](../README.md#findings-from-the-demo-app).

---

## 1. Working with the vendor's data

### The vendor sends the same data in different shapes
- **What happened:** One screen of reviews came wrapped one way. A single review came wrapped another way. Some fields were sometimes empty.
- **Why it mattered:** The app could show blank screens or crash on the next small change.
- **What we did:** We added one "translator" step. Everything from the vendor passes through it and comes out in one clean, predictable shape.

### The vendor's error messages are technical
- **What happened:** Errors came back as codes and developer wording, in four different formats.
- **Why it mattered:** A restaurant manager should never see "422 Unprocessable".
- **What we did:** We wrote a plain-English message for every error we saw. Anything unknown shows a friendly "Something went wrong. Try again in a moment."

### The vendor's service blocked our first requests
- **What happened:** The vendor's firewall refused requests that didn't say which app was calling.
- **What we did:** The app now introduces itself on every request.

---

## 2. Review site rules

### Every review site has different rules
- **What happened:** Length limits, "no links", "no emoji", "reply within 7 days" and "only one reply ever" all differ by site.
- **Why it mattered:** A reply that breaks a rule is rejected after the person has already approved it.
- **What we did:** The app checks the rules **while the person types**, and checks them **again** just before posting. Problems show as clear messages, and the Approve button stays off until the reply is fine.

### The vendor gives different DoorDash limits
- **What happened:** The docs and the live data disagree on how long a DoorDash reply can be.
- **What we did:** The app follows the live data until the vendor answers.

### Some replies can never be changed
- **What happened:** On sites like DoorDash, a posted reply is permanent.
- **What we did:** The confirmation step shows an extra warning on those sites.

### Some reviews can't get an AI draft
- **What happened:** "Draft with AI" failed with a red error on about half the reviews. These were reviews with stars only and no written text. The AI has nothing to reply to.
- **Why it mattered:** It looked like a bug, and each attempt used up the AI allowance.
- **What we did:** For these reviews the button is now off and says why. The server also checks this before calling the vendor.

---

## 3. Posting replies safely

### Posting is not instant
- **What happened:** After we send a reply, the review site takes about 8 seconds to publish it.
- **Why it mattered:** Without feedback, people think it failed and click again.
- **What we did:** The reply shows "Posting…", the app checks back on its own, and then it switches to "Replied". A small pop-up confirms each step.

### A double click could post twice
- **What we did:** While one reply is being posted, the app refuses a second one for the same review.

### Replies only go out after approval
- **What we did:** Nothing is ever posted automatically. A person must click Approve and then confirm.

---

## 4. The test environment

### The vendor's test data resets
- **What happened:** The test data starts fresh every time our app restarts.
- **Why it mattered:** Replies posted during a demo disappear after a restart.
- **What we did:** We documented it. A fixed test key can be added to keep the same data.

---

## 5. The AI assistant

### Getting it running needed extra setup steps
- **What happened:** The assistant runs on Claude. The sign-in tool wasn't installed on the Mac, and one setup command was first run from the wrong folder.
- **What we did:** We installed the tool, ran the setup from the right place, and wrote the exact steps into the README.

### The vendor's AI helper could change live data
- **What we did:** We switched off the one tool that can make changes. The assistant can only read. It can never post, edit or delete.

### Keeping the cost under control
- **What we did:** Each chat has a $2 spending limit. When it's reached, the person is asked to start a new chat.

### The assistant didn't know today's date
- **What happened:** Asked about "this month", it had to guess which month.
- **What we did:** Every question now includes today's date.

### Answers showed raw formatting symbols
- **What happened:** Bold text and lists appeared with asterisks, like `**230**`.
- **What we did:** Answers are now shown properly formatted.

---

## 6. Testing

### Tests had to be reliable and free
- **What happened:** Testing against the vendor's live service is slow, changes from day to day, and posts real replies.
- **What we did:** Most tests use fixed sample data. They run in seconds and give the same result every time. One separate test uses the real vendor test environment, and it only runs when someone asks for it.

### Making sure the tests actually catch problems
- **What we did:** We broke one rule on purpose. Six tests failed straight away. Then we put the rule back.

### The test tools needed a newer setup
- **What happened:** The testing tool wouldn't install with the project's older settings.
- **What we did:** We updated one setting to match the computer's current version.

---

## 7. The redesign

### The app briefly showed an error after the new design packages
- **What happened:** New design packages were added while the app was running. It kept old copies in memory and showed an error.
- **What we did:** A restart fixed it. Nothing in the app itself was wrong.

### The new design broke some tests
- **What happened:** The new confirmation window works differently, so tests looking for the old one failed. We missed one test at first.
- **What we did:** We updated all the tests and ran everything again. Everything now passes.

### Small details that felt wrong
- An "already replied" note looked like an error. It's now grey, not amber.
- Opening the assistant popped up a tooltip straight away. The cursor now goes to the message box instead.

---

## Still open

| Item | Why it matters |
|---|---|
| DoorDash reply limit (waiting on the vendor) | Some replies may be rejected after approval |
| Test data resets when the app restarts | Demo replies disappear |
| Filter counts only include reviews loaded so far | "Needs reply 4" may not be the full total until you load more |
