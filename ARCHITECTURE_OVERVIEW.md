# BrowserOS Agent - Architecture Overview & Enhancement Guide

## 🎯 Executive Summary

BrowserOS Agent is a sophisticated Chrome extension that provides AI-powered web automation using LLM agents. The system is built around a unified **BrowserAgent** that handles all task execution through intelligent planning, tool invocation, and real-time streaming to the UI.

### Key Strengths
- **Unified Agent Architecture**: Single BrowserAgent handles all tasks through classification → planning → execution
- **Real-time Streaming**: Live updates to UI during agent execution
- **Comprehensive Tool System**: 20+ tools covering navigation, interaction, extraction, and MCP integration
- **Multi-Provider LLM Support**: Anthropic, OpenAI, Google Gemini, Ollama, and BrowserOS proxy
- **Chrome Extension Integration**: Native browser automation via BrowserOS APIs
- **Performance Monitoring**: Built-in profiling and tracing capabilities

### Current Limitations & Enhancement Opportunities
- **Verbose DOM Analysis**: Currently extracts entire page structure, leading to token bloat
- **Limited Semantic Understanding**: Relies on raw DOM elements rather than semantic page structure
- **No Page Type Detection**: Doesn't distinguish between e-commerce, forms, content pages, etc.
- **Inefficient Element Selection**: Uses nodeId-based selection instead of semantic targeting

---

## 🏗️ Core Architecture

### 1. Main Orchestration Layer

#### **BrowserAgent** (`src/lib/agent/BrowserAgent.ts`)
**The Heart of the System** - Single unified agent handling all automation tasks.

```typescript
// Core execution flow
async execute(task: string, metadata?: ExecutionMetadata): Promise<void> {
  // 1. Transform special tasks
  const transformedTask = this._transformSpecialTasks(task);
  
  // 2. Initialize execution context
  this._initializeExecution(transformedTask);
  
  // 3. Classify task complexity
  const classification = await this._classifyTask(transformedTask);
  
  // 4. Route to appropriate strategy
  if (classification.is_simple_task) {
    await this._executeSimpleTaskStrategy(transformedTask);
  } else {
    await this._executeMultiStepStrategy(transformedTask);
  }
  
  // 5. Generate final result
  await this._generateTaskResult(transformedTask);
}
```

**Key Features:**
- **Dual Execution Strategies**: Simple tasks (direct execution) vs Complex tasks (planning-based)
- **Streaming LLM Integration**: Real-time response streaming with tool call processing
- **Tool Management**: 20+ registered tools for comprehensive browser automation
- **Error Handling**: Robust error handling with user cancellation support
- **Performance Monitoring**: Built-in profiling and metrics collection

#### **ExecutionContext** (`src/lib/runtime/ExecutionContext.ts`)
**Runtime State Management** - Centralized execution context and state.

```typescript
export class ExecutionContext {
  readonly executionId: string
  abortSignal: AbortSignal
  browserContext: BrowserContext
  messageManager: MessageManager
  todoStore: TodoStore
  // ... additional state management
}
```

**Responsibilities:**
- Browser context management
- Message history tracking
- Abort signal handling
- TODO list management
- Human input coordination
- Execution metrics collection

### 2. Browser Integration Layer

#### **BrowserContext** (`src/lib/browser/BrowserContext.ts`)
**Multi-Tab Browser Management** - Simplified V2 architecture using Chrome APIs.

```typescript
export class BrowserContext {
  // Core page operations
  async getCurrentPage(): Promise<BrowserPage>
  async switchTab(tabId: number): Promise<BrowserPage>
  async navigateTo(url: string): Promise<void>
  
  // State management
  async getBrowserState(simplified?: boolean): Promise<BrowserState>
  async getBrowserStateString(simplified?: boolean): Promise<string>
}
```

**Key Features:**
- **Multi-tab Support**: Manage multiple browser tabs simultaneously
- **Execution Locking**: Lock execution to specific tabs
- **State Caching**: Efficient browser state caching with TTL
- **Simplified API**: Clean interface without Puppeteer dependencies

#### **BrowserPage** (`src/lib/browser/BrowserPage.ts`)
**Individual Page Wrapper** - Enhanced page operations with BrowserOS integration.

```typescript
export class BrowserPage {
  // Element interaction
  async clickElement(nodeId: number): Promise<void>
  async inputText(nodeId: number, text: string): Promise<void>
  async scrollToElement(nodeId: number): Promise<boolean>
  
  // State extraction
  async getClickableElementsString(simplified?: boolean): Promise<string>
  async getTypeableElementsString(simplified?: boolean): Promise<string>
  async getHierarchicalStructure(): Promise<string | null>
}
```

**Key Features:**
- **Snapshot Caching**: 100ms TTL cache for interactive snapshots
- **Element Formatting**: Structured element representation with context
- **Visual Feedback**: Pointer overlays for user interaction visibility
- **Stability Management**: Wait for page stability after actions

#### **BrowserOSAdapter** (`src/lib/browser/BrowserOSAdapter.ts`)
**Chrome Extension Bridge** - Direct integration with Chrome BrowserOS APIs.

```typescript
export class BrowserOSAdapter {
  // Core interactions
  async getInteractiveSnapshot(tabId: number): Promise<InteractiveSnapshot>
  async click(tabId: number, nodeId: number): Promise<void>
  async inputText(tabId: number, nodeId: number, text: string): Promise<void>
  
  // Advanced features
  async captureScreenshot(tabId: number, size?: ScreenshotSizeKey): Promise<string>
  async executeJavaScript(tabId: number, code: string): Promise<any>
}
```

### 3. Tool System Architecture

#### **ToolManager** (`src/lib/tools/ToolManager.ts`)
**Centralized Tool Registry** - Manages all available tools for the agent.

```typescript
export class ToolManager {
  private tools: Map<string, DynamicStructuredTool> = new Map();
  
  register(tool: DynamicStructuredTool): void
  get(name: string): DynamicStructuredTool | undefined
  getAll(): DynamicStructuredTool[]
  getDescriptions(): string
}
```

#### **Core Tool Categories**

**1. Planning & Classification Tools**
- `ClassificationTool`: Determines task complexity (simple vs complex)
- `PlannerTool`: Creates multi-step execution plans
- `TodoManagerTool`: Manages task TODO lists
- `ValidatorTool`: Validates task completion

**2. Navigation Tools**
- `NavigationTool`: URL navigation, back/forward, refresh
- `InteractionTool`: Element clicking, typing, clearing
- `ScrollTool`: Page scrolling operations
- `SearchTool`: Page content searching

**3. Tab Management Tools**
- `TabOperationsTool`: Open, close, switch tabs
- `GroupTabsTool`: Tab grouping operations
- `GetSelectedTabsTool`: Multi-tab selection

**4. Utility Tools**
- `ScreenshotTool`: Visual page capture
- `ExtractTool`: Structured data extraction
- `StorageTool`: Local storage operations
- `HumanInputTool`: Human-in-the-loop interactions

**5. MCP Integration Tools**
- `MCPTool`: External service integration (Gmail, GitHub, etc.)

### 4. LLM Integration Layer

#### **LangChainProvider** (`src/lib/llm/LangChainProvider.ts`)
**Multi-Provider LLM Management** - Supports multiple LLM providers with unified interface.

```typescript
export class LangChainProvider {
  async getLLM(options?: { temperature?: number; maxTokens?: number }): Promise<BaseChatModel>
  async getModelCapabilities(): Promise<ModelCapabilities>
  
  // Provider-specific implementations
  private _createBrowserOSLLM(): ChatOpenAI
  private _createAnthropicLLM(): ChatAnthropic
  private _createOpenAICompatibleLLM(): ChatOpenAI
  private _createGeminiLLM(): ChatGoogleGenerativeAI
  private _createOllamaLLM(): ChatOllama
}
```

**Supported Providers:**
- **BrowserOS**: Built-in proxy (no API key required)
- **Anthropic**: Claude models with vision support
- **OpenAI**: GPT models with reasoning model detection
- **Google Gemini**: Gemini 2.5 Flash with large context windows
- **Ollama**: Local model support
- **Custom**: OpenAI-compatible endpoints

**Key Features:**
- **Token Counting Optimization**: Fast approximation using bit operations
- **Model Capabilities Detection**: Automatic context window and vision support detection
- **Streaming Support**: Real-time response streaming
- **Error Handling**: Robust provider fallback mechanisms

### 5. UI Architecture

#### **Side Panel** (`src/sidepanel/`)
**Primary User Interface** - React-based side panel with real-time streaming.

```typescript
// Main App Component
export function App() {
  const { connected } = useSidePanelPortMessaging()
  const { humanInputRequest } = useMessageHandler()
  
  return (
    <ErrorBoundary>
      <div className="h-screen bg-background">
        <Chat isConnected={connected} />
        {humanInputRequest && <HumanInputDialog />}
      </div>
    </ErrorBoundary>
  )
}
```

**Key Components:**
- **Chat Interface**: Real-time message streaming
- **Human Input Dialog**: Interactive user prompts
- **Settings Management**: Theme, font size, provider configuration
- **Error Boundaries**: Graceful error handling
- **Accessibility**: Screen reader support and keyboard navigation

#### **New Tab Interface** (`src/newtab/`)
**Alternative Entry Point** - Custom new tab page with agent templates.

**Key Features:**
- **Agent Templates**: Pre-configured automation workflows
- **Provider Selection**: LLM provider configuration
- **Quick Actions**: Common automation tasks
- **Query Injection**: Automatic query insertion into active page

### 6. Chrome Extension Structure

#### **Manifest Configuration** (`manifest.json`)
```json
{
  "manifest_version": 3,
  "permissions": [
    "activeTab", "storage", "scripting", "tabs", "tabGroups",
    "debugger", "sidePanel", "browserOS", "webNavigation"
  ],
  "background": { "service_worker": "background.js" },
  "side_panel": { "default_path": "sidepanel.html" },
  "chrome_url_overrides": { "newtab": "newtab.html" }
}
```

#### **Background Script** (`src/background/index.ts`)
**Message Routing Hub** - Handles all extension communication.

```typescript
// Handler registration
const executionHandler = new ExecutionHandler()
const providersHandler = new ProvidersHandler()
const mcpHandler = new MCPHandler()
const planHandler = new PlanHandler()

// Message routing
messageRouter.registerHandler(MessageType.EXECUTE_QUERY, executionHandler.handleExecuteQuery)
messageRouter.registerHandler(MessageType.CANCEL_TASK, executionHandler.handleCancelTask)
// ... additional handlers
```

---

## 🔄 Execution Flow

### 1. Task Classification Flow
```
User Query → BrowserAgent.execute() → ClassificationTool
                                    ↓
                              Simple Task? → Yes → Direct Tool Execution
                                    ↓
                                   No → PlannerTool → Multi-step Plan
```

### 2. Simple Task Execution
```typescript
// Direct execution without planning
for (let attempt = 1; attempt <= MAX_STEPS_FOR_SIMPLE_TASKS; attempt++) {
  const instruction = `The user's goal is: "${task}". Please take the next best action.`;
  const turnResult = await this._executeSingleTurn(instruction);
  
  if (turnResult.doneToolCalled) return; // Success
  if (turnResult.requiresHumanInput) await this._waitForHumanInput();
}
```

### 3. Complex Task Execution
```typescript
// Multi-step planning and execution
while (outer_loop_index < MAX_STEPS_OUTER_LOOP) {
  // 1. Create or use existing plan
  const plan = await this._createMultiStepPlan(task);
  
  // 2. Convert plan to TODOs
  await this._updateTodosFromPlan(plan);
  
  // 3. Execute TODOs sequentially
  while (currentTodos.includes('- [ ]')) {
    const turnResult = await this._executeSingleTurn(instruction);
    // Handle completion, re-planning, or human input
  }
  
  // 4. Validate completion
  const validationResult = await this._validateTaskCompletion(task);
  if (validationResult.isComplete) return;
}
```

### 4. Tool Execution Flow
```typescript
// Single turn execution with streaming
async _executeSingleTurn(instruction: string): Promise<SingleTurnResult> {
  // 1. Add instruction to message history
  this.messageManager.addHuman(instruction);
  
  // 2. Invoke LLM with streaming
  const llmResponse = await this._invokeLLMWithStreaming();
  
  // 3. Process tool calls
  if (llmResponse.tool_calls?.length > 0) {
    const toolsResult = await this._processToolCalls(llmResponse.tool_calls);
    return toolsResult;
  }
  
  // 4. Handle text response
  this.messageManager.addAI(llmResponse.content);
  return { doneToolCalled: false, requirePlanningCalled: false, requiresHumanInput: false };
}
```

---

## 🎯 Semantic Layer Enhancement Opportunities

### Current State Analysis

The system currently relies on **raw DOM element extraction** through the BrowserOS API, which provides:

```typescript
// Current browser state structure
export const BrowserStateSchema = z.object({
  clickableElements: z.array(z.object({
    nodeId: z.number(),  // Sequential index
    text: z.string(),    // Element text
    tag: z.string()      // HTML tag
  })),
  typeableElements: z.array(z.object({
    nodeId: z.number(),
    text: z.string(),
    tag: z.string()
  })),
  hierarchicalStructure: z.string().nullable().optional()
})
```

**Problems with Current Approach:**
1. **Token Bloat**: Extracts entire page structure, leading to massive context
2. **No Semantic Understanding**: Treats all elements equally regardless of purpose
3. **Inefficient Element Selection**: Uses numeric nodeIds instead of semantic targeting
4. **No Page Type Detection**: Doesn't understand if page is e-commerce, form, content, etc.

### Proposed Semantic Layer Architecture

#### 1. **Page Type Detection** (`src/lib/semantic/PageTypeDetector.ts`)
```typescript
export enum PageType {
  ECOMMERCE = 'ecommerce',
  FORM = 'form',
  CONTENT = 'content',
  SEARCH_RESULTS = 'search_results',
  DASHBOARD = 'dashboard',
  SOCIAL_MEDIA = 'social_media',
  NEWS = 'news',
  UNKNOWN = 'unknown'
}

export class PageTypeDetector {
  async detectPageType(browserState: BrowserState): Promise<PageType> {
    // Analyze URL patterns, element types, and content structure
    // Return semantic page type
  }
}
```

#### 2. **Semantic Element Extraction** (`src/lib/semantic/SemanticExtractor.ts`)
```typescript
export interface SemanticElement {
  id: string;                    // Semantic ID (e.g., "add-to-cart-button")
  type: ElementType;             // Semantic type
  purpose: ElementPurpose;       // What it does
  context: string;               // Where it appears
  nodeId: number;                // Original BrowserOS nodeId
  confidence: number;            // Detection confidence
}

export enum ElementType {
  BUTTON = 'button',
  INPUT_FIELD = 'input_field',
  LINK = 'link',
  IMAGE = 'image',
  TEXT = 'text',
  CONTAINER = 'container'
}

export enum ElementPurpose {
  NAVIGATION = 'navigation',
  FORM_SUBMISSION = 'form_submission',
  PURCHASE = 'purchase',
  SEARCH = 'search',
  SOCIAL_SHARE = 'social_share',
  CONTENT_CONSUMPTION = 'content_consumption'
}

export class SemanticExtractor {
  async extractSemanticElements(
    browserState: BrowserState, 
    pageType: PageType
  ): Promise<SemanticElement[]> {
    // Extract elements with semantic understanding
    // Group related elements (e.g., form fields)
    // Identify primary actions vs secondary actions
  }
}
```

#### 3. **Enhanced Browser State** (`src/lib/semantic/SemanticBrowserState.ts`)
```typescript
export const SemanticBrowserStateSchema = z.object({
  // Existing fields
  tabId: z.number(),
  url: z.string(),
  title: z.string(),
  
  // New semantic fields
  pageType: z.nativeEnum(PageType),
  semanticElements: z.array(SemanticElementSchema),
  
  // Structured content areas
  contentAreas: z.array(z.object({
    type: z.enum(['header', 'navigation', 'main_content', 'sidebar', 'footer']),
    elements: z.array(SemanticElementSchema)
  })),
  
  // Primary actions (most important elements)
  primaryActions: z.array(SemanticElementSchema),
  
  // Form detection
  forms: z.array(z.object({
    id: z.string(),
    fields: z.array(SemanticElementSchema),
    submitButton: SemanticElementSchema.optional()
  }))
})
```

#### 4. **Semantic Tool Integration** (`src/lib/tools/semantic/SemanticInteractionTool.ts`)
```typescript
export class SemanticInteractionTool {
  async clickByPurpose(purpose: ElementPurpose, context?: string): Promise<ToolOutput> {
    // Find element by semantic purpose instead of nodeId
    // "Click the add to cart button" → finds purchase-purpose button
  }
  
  async fillFormByFieldType(fieldType: string, value: string): Promise<ToolOutput> {
    // "Fill email field" → finds input with email type/purpose
  }
  
  async navigateByContext(context: string): Promise<ToolOutput> {
    // "Go to checkout" → finds navigation element with checkout context
  }
}
```

### Implementation Strategy

#### Phase 1: Page Type Detection
**Files to Modify:**
- `src/lib/browser/BrowserContext.ts` - Add page type detection
- `src/lib/semantic/PageTypeDetector.ts` - New semantic detector
- `src/lib/browser/BrowserState.ts` - Update schema

**Implementation:**
```typescript
// In BrowserContext.getBrowserState()
const pageType = await this.pageTypeDetector.detectPageType(basicState);
const semanticState = { ...basicState, pageType };
```

#### Phase 2: Semantic Element Extraction
**Files to Modify:**
- `src/lib/semantic/SemanticExtractor.ts` - New semantic extractor
- `src/lib/tools/navigation/InteractionTool.ts` - Add semantic targeting
- `src/lib/agent/BrowserAgent.prompt.ts` - Update prompts for semantic understanding

**Implementation:**
```typescript
// Enhanced element selection
const semanticElements = await this.semanticExtractor.extractSemanticElements(
  browserState, 
  pageType
);

// Semantic tool calls
await this.clickByPurpose(ElementPurpose.PURCHASE, "add to cart");
await this.fillFormByFieldType("email", "user@example.com");
```

#### Phase 3: Context-Aware Prompts
**Files to Modify:**
- `src/lib/agent/BrowserAgent.prompt.ts` - Update system prompts
- `src/lib/tools/classification/ClassificationTool.ts` - Add semantic context
- `src/lib/tools/planning/PlannerTool.ts` - Use semantic understanding

**Enhanced Prompts:**
```typescript
// Instead of raw DOM elements
const semanticPrompt = `
You are on a ${pageType} page with these key elements:
- Primary actions: ${primaryActions.map(a => a.purpose).join(', ')}
- Forms: ${forms.map(f => f.fields.map(field => field.type).join(', '))}
- Navigation: ${navigationElements.map(n => n.context).join(', ')}

Use semantic targeting: clickByPurpose("purchase") instead of click(123)
`;
```

### Benefits of Semantic Layer

1. **Reduced Token Usage**: 70-80% reduction in context size
2. **Improved Accuracy**: Semantic understanding vs raw DOM parsing
3. **Better Generalization**: Works across different page layouts
4. **Enhanced User Experience**: More natural language interactions
5. **Faster Execution**: Less data to process and analyze

---

## 🚀 Key Files for Enhancement

### Critical Files to Modify

#### 1. **Browser State Management**
- `src/lib/browser/BrowserContext.ts` - Add semantic state extraction
- `src/lib/browser/BrowserPage.ts` - Integrate semantic element detection
- `src/lib/browser/ElementFormatter.ts` - Add semantic formatting

#### 2. **Tool System**
- `src/lib/tools/navigation/InteractionTool.ts` - Add semantic targeting
- `src/lib/tools/navigation/NavigationTool.ts` - Context-aware navigation
- `src/lib/tools/ToolManager.ts` - Register semantic tools

#### 3. **Agent Prompts**
- `src/lib/agent/BrowserAgent.prompt.ts` - Update for semantic understanding
- `src/lib/tools/classification/ClassificationTool.ts` - Add page type context
- `src/lib/tools/planning/PlannerTool.ts` - Use semantic planning

#### 4. **New Semantic Components**
- `src/lib/semantic/PageTypeDetector.ts` - Page type detection
- `src/lib/semantic/SemanticExtractor.ts` - Semantic element extraction
- `src/lib/semantic/SemanticBrowserState.ts` - Enhanced state schema
- `src/lib/tools/semantic/SemanticInteractionTool.ts` - Semantic tools

### Integration Points

#### 1. **BrowserContext Integration**
```typescript
// In BrowserContext.getBrowserState()
public async getSemanticBrowserState(): Promise<SemanticBrowserState> {
  const basicState = await this.getBrowserState();
  const pageType = await this.pageTypeDetector.detectPageType(basicState);
  const semanticElements = await this.semanticExtractor.extractSemanticElements(
    basicState, 
    pageType
  );
  
  return {
    ...basicState,
    pageType,
    semanticElements,
    contentAreas: this._extractContentAreas(semanticElements),
    primaryActions: this._identifyPrimaryActions(semanticElements),
    forms: this._detectForms(semanticElements)
  };
}
```

#### 2. **Agent Prompt Enhancement**
```typescript
// In BrowserAgent.prompt.ts
export function generateSemanticSystemPrompt(toolDescriptions: string): string {
  return `
You are a semantic web automation agent. Instead of using raw DOM elements, 
you understand page structure and purpose:

PAGE TYPES:
- E-commerce: Shopping, product pages, checkout flows
- Forms: Data entry, registration, contact forms  
- Content: Articles, blogs, documentation
- Search: Results pages, filters, sorting

SEMANTIC TARGETING:
- clickByPurpose("purchase") - Find purchase-related buttons
- fillFormByFieldType("email", value) - Fill email fields
- navigateByContext("checkout") - Navigate to checkout

Use semantic understanding for more accurate and efficient automation.
${toolDescriptions}
`;
}
```

#### 3. **Tool Registration**
```typescript
// In BrowserAgent._registerTools()
this.toolManager.register(createSemanticInteractionTool(this.executionContext));
this.toolManager.register(createSemanticNavigationTool(this.executionContext));
this.toolManager.register(createSemanticFormTool(this.executionContext));
```

---

## 📊 Performance & Monitoring

### Current Performance Features

#### **PerformanceProfiler** (`src/lib/utils/PerformanceProfiler.ts`)
```typescript
// Manual profiling
PerformanceProfiler.start('operation');
await performOperation();
PerformanceProfiler.end('operation');

// Async wrapper
await PerformanceProfiler.profile('fetch-data', async () => {
  return await fetchData();
});

// Method decorator
@PerformanceProfiler.profileMethod()
async processData() { }
```

#### **TraceDecorator** (`src/lib/utils/TraceDecorator.ts`)
```typescript
class MyAgent {
  @trace
  async executeAgent() {
    // Method execution automatically traced
  }
}
```

### Monitoring Capabilities
- **Color-coded Performance**: 🟢 <500ms, 🟡 500-1000ms, 🔴 >1000ms
- **Chrome DevTools Integration**: Performance API marks/measures
- **Chrome Tracing**: Viewable at `chrome://tracing`
- **Perfetto Export**: Lightweight method-level tracing

---

## 🔧 Development Guidelines

### Code Style & Standards
- **TypeScript with Zod**: All data structures use Zod schemas
- **Path Aliases**: Use `@/lib` instead of relative paths
- **Method Ordering**: Constructor → Getters → Creators → Actions → Predicates → Private
- **Error Handling**: Guard clauses and early returns
- **Performance**: Built-in profiling and monitoring

### Testing Framework
- **Vitest**: Primary testing framework (not Jest)
- **Unit Tests**: Test behavior, not implementation
- **Integration Tests**: Real LLM calls, minimal mocking
- **Test Structure**: AAA pattern (Arrange, Act, Assert)

### Architecture Principles
- **Single Responsibility**: Each class has one clear purpose
- **Dependency Injection**: ExecutionContext provides all dependencies
- **Tool-based Design**: Extend functionality through tools, not agents
- **Streaming First**: Real-time updates throughout the system

---

## 🎯 Conclusion

BrowserOS Agent is a well-architected system with strong foundations for semantic enhancement. The proposed semantic layer will significantly improve:

1. **Efficiency**: 70-80% reduction in token usage
2. **Accuracy**: Semantic understanding vs raw DOM parsing  
3. **User Experience**: More natural language interactions
4. **Maintainability**: Cleaner, more focused code

The key to success is implementing the semantic layer incrementally, starting with page type detection and gradually adding semantic element extraction and context-aware tools.

**Next Steps:**
1. Implement `PageTypeDetector` for basic page classification
2. Create `SemanticExtractor` for element purpose detection
3. Update `BrowserAgent` prompts for semantic understanding
4. Add semantic tools for more natural interactions
5. Measure performance improvements and user satisfaction

This architecture provides a solid foundation for building a truly intelligent web automation agent that understands not just what elements exist, but what they mean and how they should be used.
