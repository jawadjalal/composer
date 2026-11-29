---
"@captain/composer": major
---

The composer is now five things: the field, attach, the model, a Captain toggle, and send (Stop while it works). Everything else is gone. Status, spend and the plan belong in the thread.

Breaking:
- `captain`, `defaultCaptain` and `onCaptainChange` are now `boolean`, and `ComposerMessage.captain` is `boolean`. The Captain decides the swarm size, autonomy, budget and agent types. `CaptainSettings`, `Autonomy` and `DEFAULT_CAPTAIN` are removed.
- `Composer.Captain` is a single toggle (`aria-pressed`). The panel is gone, and so are its `sizes`, `budgets` and `types` props.
- Removed `Composer.Meter`, the `Usage` type and the `usage` prop, along with every token and dollar figure.
- Removed `Composer.Status`, the Working timer, and the `thinking` prop.
- Removed `Composer.Footer` and the `footer` prop. Put the repo and branch in your own layout if you need them.
- Removed `ModelOption.description`, the effort label. The picker shows the model name only.
- Send has two modes, `send` and `stop`. While a turn runs the button is Stop, and Enter adds to the task through the queue. The `queue` mode and its "Queue message" label are gone.
- The default placeholder is "Ask the Captain", or "Ask <model>" with the Captain off. While a turn runs it is "Add to the task". Pass `placeholder` to set your own.
- Send at rest with nothing to send is a quiet bare arrow; it fills to the ink block once there is text.
