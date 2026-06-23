import { ChatModelAdapter } from "@assistant-ui/react";
import { invoke } from "@tauri-apps/api/core";

export const mockFeedbackAdapter = {
  submit: async ({ type, message }: { type: "positive" | "negative"; message: any }) => {
    console.info(`[Mock Feedback] Received ${type} feedback for message ID: ${message.id}`);
  }
};

export const amosAdapter: ChatModelAdapter = {
  async *run({ messages, abortSignal }) {
    // Convert assistant-ui messages to Amos ChatMessage format
    // And read any non-image attachments asynchronously on the frontend to inject them
    const amosMessages = await Promise.all(
      messages.map(async (msg) => {
        const role = msg.role;
        const content = msg.content.map((part) => {
          if (part.type === "text") {
            return { type: "text" as const, text: part.text };
          } else if (part.type === "image") {
            return { 
              type: "image_url" as const, 
              image_url: { url: part.image } 
            };
          }
          return part;
        });

        // Extract non-image attachments (text/code/PDFs)
        const textAttachmentsContent = await Promise.all(
          (msg.attachments || [])
            .filter((att: any) => att.type !== "image" && att.file)
            .map(async (att: any) => {
              const file = att.file!;
              try {
                // Read content as text
                const text = await new Promise<string>((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onload = () => resolve(reader.result as string);
                  reader.onerror = () => reject(reader.error);
                  reader.readAsText(file);
                });
                return `[Attached File: ${file.name}]\n${text}\n[End of Attached File: ${file.name}]`;
              } catch (e) {
                console.error(`Failed to read file attachment ${file.name}:`, e);
                return `[Attached File: ${file.name}] (Failed to read content: ${e})`;
              }
            })
        );

        if (textAttachmentsContent.length > 0) {
          const lastTextPart = content.find((part) => part.type === "text") as { type: "text"; text: string } | undefined;
          if (lastTextPart) {
            lastTextPart.text = `${lastTextPart.text}\n\n${textAttachmentsContent.join("\n\n")}`;
          } else {
            content.push({ type: "text" as const, text: textAttachmentsContent.join("\n\n") });
          }
        }

        return { role, content };
      })
    );

    try {
      let response: string;
      const forceMock = import.meta.env.VITE_AMOS_FORCE_MOCK === "1";
      const isTauri = typeof window !== "undefined" && ((window as any).__TAURI_INTERNALS__ || (window as any).__tauri_ipc__);

      if (!forceMock && isTauri) {
        // Native desktop path: ask the Rust side to call the local Hermes API server.
        response = await invoke<string>("ask_hermes", { messages: amosMessages });
        yield {
          content: [{ type: "text" as const, text: response }]
        };
      } else {
        // Browser/dev fallback only. Production Tauri builds should use the real backend.
        if (forceMock) {
          console.info("Using mock response because VITE_AMOS_FORCE_MOCK=1.");
        } else {
          console.warn("Tauri environment not detected, using mock response.");
        }
        
        // Get the last user message text
        const lastUserMsg = messages[messages.length - 1];
        const userText = (lastUserMsg?.content.find((p: any) => p.type === "text") as any)?.text?.toLowerCase() || "";
        const attachments = lastUserMsg?.attachments || [];

        // Check if there are attachments
        if (attachments.length > 0) {
          const fileList = attachments.map((a: any) => `\`${a.name}\` (${a.contentType || "unknown type"})`).join(", ");
          yield {
            content: [
              {
                type: "text" as const,
                text: `I have received and processed your attachment(s): ${fileList}.\n\nBelow is a summary of the uploaded metadata:\n\n| Attribute | Details |\n| :--- | :--- |\n| **Files** | ${fileList} |\n| **Status** | Ingested successfully into the Amos frontend context |\n| **Content** | Ready for visual analysis |\n\nLet me know how you want to proceed with this content!`
              }
            ]
          };
          return;
        }

        // 1. Weather Tool Scenario
        if (userText.includes("weather")) {
          yield {
            content: [
              {
                type: "reasoning" as const,
                text: "Analyzing query: The user is asking about the weather. I need to run the weather tool to get forecast conditions for San Francisco."
              }
            ]
          };
          await new Promise((resolve) => setTimeout(resolve, 800));

          yield {
            content: [
              {
                type: "reasoning" as const,
                text: "Analyzing query: The user is asking about the weather. I need to run the weather tool to get forecast conditions for San Francisco."
              },
              {
                type: "tool-call" as const,
                toolCallId: "weather_call_1",
                toolName: "get_weather",
                argsText: '{"city": "San Francisco"}',
                args: { city: "San Francisco" },
                status: { type: "running" as const }
              }
            ]
          };
          await new Promise((resolve) => setTimeout(resolve, 1200));

          yield {
            content: [
              {
                type: "reasoning" as const,
                text: "Analyzing query: The user is asking about the weather. I need to run the weather tool to get forecast conditions for San Francisco."
              },
              {
                type: "tool-call" as const,
                toolCallId: "weather_call_1",
                toolName: "get_weather",
                argsText: '{"city": "San Francisco"}',
                args: { city: "San Francisco" },
                result: {
                  temperature: 18,
                  humidity: 65,
                  wind_speed: 12,
                  condition: "Partly Cloudy with minor fog"
                },
                status: { type: "complete" as const }
              },
              {
                type: "text" as const,
                text: "The current weather in **San Francisco** is 18°C (64°F) with partly cloudy conditions and typical morning fog. Humidity is around 65%, and winds are blowing at 12 km/h."
              }
            ]
          };
          return;
        }

        // 2. Calculator Scenario
        if (userText.includes("math") || userText.includes("calc") || userText.includes("evaluate")) {
          yield {
            content: [
              {
                type: "reasoning" as const,
                text: "Analyzing equation: The user wants to calculate '2 + 2 * 3'. Using Order of Operations (PEMDAS), I should execute this on the calculator tool."
              }
            ]
          };
          await new Promise((resolve) => setTimeout(resolve, 800));

          yield {
            content: [
              {
                type: "reasoning" as const,
                text: "Analyzing equation: The user wants to calculate '2 + 2 * 3'. Using Order of Operations (PEMDAS), I should execute this on the calculator tool."
              },
              {
                type: "tool-call" as const,
                toolCallId: "math_call_1",
                toolName: "evaluate_math",
                argsText: '{"expression": "2 + 2 * 3"}',
                args: { expression: "2 + 2 * 3" },
                status: { type: "running" as const }
              }
            ]
          };
          await new Promise((resolve) => setTimeout(resolve, 1000));

          yield {
            content: [
              {
                type: "reasoning" as const,
                text: "Analyzing equation: The user wants to calculate '2 + 2 * 3'. Using Order of Operations (PEMDAS), I should execute this on the calculator tool."
              },
              {
                type: "tool-call" as const,
                toolCallId: "math_call_1",
                toolName: "evaluate_math",
                argsText: '{"expression": "2 + 2 * 3"}',
                args: { expression: "2 + 2 * 3" },
                result: { value: 8 },
                status: { type: "complete" as const }
              },
              {
                type: "text" as const,
                text: "The result of evaluation is **8**.\n\nHere are some math equations rendered in LaTeX:\n\nInline: $f(x) = x^2$\n\nBlock:\n$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$"
              }
            ]
          };
          return;
        }

        // 3. Code Execution Scenario
        if (userText.includes("run") || userText.includes("execute") || userText.includes("sandbox")) {
          yield {
            content: [
              {
                type: "tool-call" as const,
                toolCallId: "code_call_1",
                toolName: "execute_code",
                argsText: '{"language": "python", "code": "def greet(name):\\n    return f\'Hello, {name}!\'\\n\\nprint(greet(\'Amos\'))"}',
                args: { language: "python", code: "def greet(name):\n    return f'Hello, {name}!'\n\nprint(greet('Amos'))" },
                status: { type: "running" as const }
              }
            ]
          };
          await new Promise((resolve) => setTimeout(resolve, 1500));

          yield {
            content: [
              {
                type: "tool-call" as const,
                toolCallId: "code_call_1",
                toolName: "execute_code",
                argsText: '{"language": "python", "code": "def greet(name):\\n    return f\'Hello, {name}!\'\\n\\nprint(greet(\'Amos\'))"}',
                args: { language: "python", code: "def greet(name):\n    return f'Hello, {name}!'\n\nprint(greet('Amos'))" },
                result: {
                  exit_code: 0,
                  stdout: "Hello, Amos!\n",
                  stderr: ""
                },
                status: { type: "complete" as const }
              },
              {
                type: "text" as const,
                text: "The python script ran successfully in our secure local environment, and generated the correct greeting output."
              }
            ]
          };
          return;
        }

        // 4. Detailed Reasoning Scenario
        if (userText.includes("think") || userText.includes("reasoning")) {
          yield {
            content: [
              {
                type: "reasoning" as const,
                text: "Starting detailed reasoning process:\n1. The user wants to see a collapsible Chain of Thought block.\n2. I will write a multi-step analytical explanation outlining my thought path.\n3. The interface will render this in a collapsed brain-accordion panel.\n4. Standard completion response will follow."
              }
            ]
          };
          await new Promise((resolve) => setTimeout(resolve, 1200));

          yield {
            content: [
              {
                type: "reasoning" as const,
                text: "Starting detailed reasoning process:\n1. The user wants to see a collapsible Chain of Thought block.\n2. I will write a multi-step analytical explanation outlining my thought path.\n3. The interface will render this in a collapsed brain-accordion panel.\n4. Standard completion response will follow.\n\n*Self-Correction*: Ensure LaTeX formatting works inside the reasoning block. For example: $e^{i\\pi} + 1 = 0$ is valid. The rendering works fine because markdown-text renders reasoning content too."
              },
              {
                type: "text" as const,
                text: "I have thought about it carefully! Click the **Reasoning** header dropdown above to view the detailed thinking path I followed."
              }
            ]
          };
          return;
        }

        // 5. Checklist and Table Scenario
        if (userText.includes("table") || userText.includes("list") || userText.includes("checkbox")) {
          response = `Here is a Markdown table and GFM task list to test the styled components:

### GFM Checklist
- [x] Integrate KaTeX math equations
- [x] Configure code block syntax highlighting
- [ ] Implement Speech-To-Text / Text-To-Speech
- [ ] Connect production backend API

### Glassmorphic Table
| Feature | Supported | Styling |
| :--- | :---: | :--- |
| Markdown GFM | Yes | Transparent card with custom borders |
| LaTeX Math | Yes | Centered block & inline math |
| Copy-to-Clipboard | Yes | Glowing interactive tooltips |
| Theme Support | Yes | Auto dark mode matching side panel |
`;
        } else if (userText.includes("code") || userText.includes("python") || userText.includes("javascript")) {
          response = `Here is a Python code snippet with copy support:

\`\`\`python
def quick_sort(arr):
    if len(arr) <= 1:
        return arr
    pivot = arr[len(arr) // 2]
    left = [x for x in arr if x < pivot]
    middle = [x for x in arr if x == pivot]
    right = [x for x in arr if x > pivot]
    return quick_sort(left) + middle + quick_sort(right)

# Example usage:
print(quick_sort([3, 6, 8, 10, 1, 2, 1]))
# Output: [1, 1, 2, 3, 6, 8, 10]
\`\`\`

And here is a JavaScript one:

\`\`\`javascript
// Calculate Fibonacci sequence
function fibonacci(n) {
  const seq = [0, 1];
  while (seq.length < n) {
    seq.push(seq[seq.length - 1] + seq[seq.length - 2]);
  }
  return seq;
}

console.log(fibonacci(8));
\`\`\` (You can copy these blocks using the copy button on the top-right of each block!)`;
        } else {
          response = `Hello! I am the Amos Agent mock runtime. 

To test our advanced library integrations, try:
- Type **weather** to test custom Tool Call layouts + reasoning.
- Type **math** or **evaluate** to test calculator tool + math.
- Type **run** or **execute** to test terminal execution cards.
- Type **think** to test the Brain reasoning dropdown.
- Type **table** or **list** to test styled GFM tables and checklists.
- Click **+** on the left of the input to upload any file.`;
        }

        yield {
          content: [{ type: "text" as const, text: response }]
        };
      }
    } catch (error) {
      console.error("Amos API Error:", error);
      yield {
        content: [{ type: "text" as const, text: `Error: ${error}` }]
      };
    }
  }
};

export const base64AttachmentAdapter = {
  accept: "*",
  async add({ file }: { file: File }) {
    if (file.type.startsWith("image/")) {
      return new Promise<any>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          resolve({
            id: crypto.randomUUID(),
            type: "image",
            name: file.name,
            contentType: file.type,
            file,
            content: [{ type: "image", image: reader.result as string }],
            status: { type: "requires-action", reason: "composer-send" }
          });
        };
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
    } else {
      // General file attachment
      return {
        id: crypto.randomUUID(),
        type: "file",
        name: file.name,
        contentType: file.type,
        file,
        status: { type: "requires-action", reason: "composer-send" }
      };
    }
  },
  async remove() {
    return;
  },
  async send(attachment: any) {
    return {
      ...attachment,
      status: { type: "complete" }
    };
  }
};
