# AI Engineering Roadmap: course outline

6 modules, 36 topics, 247 lessons, 24 boss levels (2 Builder and 2 Detective per module).
Items marked [x] are written. Topics marked *added* were not in the original list and were approved later.

## 1. Foundation

The toolkit everything else builds on: Python, algorithms, system design, Git, SQL, math, APIs and testing.

### Python programming for AI engineering

- [x] Variables, types and core data structures (`py-types-structures`)
- [x] Functions, comprehensions and generators (`py-functions-comprehensions`)
- [x] Classes and dataclasses (`py-classes-dataclasses`)
- [x] Type hints and Pydantic models (`py-typing-pydantic`)
- [x] Errors, files and JSON (`py-errors-files-json`)
- [x] Async code with asyncio (`py-async`)
- [x] Virtual environments and packages (`py-env-packaging`)

### Data structures and algorithms

- [x] Big-O: how algorithms scale (`dsa-complexity`)
- [x] Arrays, linked lists and hash tables (`dsa-arrays-lists-hash`)
- [x] Stacks, queues and heaps (`dsa-stacks-queues-heaps`)
- [x] Trees and graphs (`dsa-trees-graphs`)
- [x] BFS, DFS and shortest paths (`dsa-graph-search`)
- [x] Sorting and searching (`dsa-sorting-searching`)
- [x] Recursion and dynamic programming (`dsa-recursion-dp`)

### System architecture

- [x] Performance, scalability, latency and throughput (`sa-scalability`)
- [x] Availability versus consistency (`sa-consistency-availability`)
- [x] Load balancers, reverse proxies and CDNs (`sa-load-balancing-cdn`)
- [x] Caching strategies (`sa-caching`)
- [x] Database scaling: replication and sharding (`sa-database-scaling`)
- [x] Queues, async work and service communication (`sa-async-communication`)
- [x] Domain model, repository and service layer (`sa-clean-architecture`)

### Git, git branching and GitHub

- [x] Commits and the three areas of Git (`git-basics`)
- [x] Branches and merging (`git-branching`)
- [x] Resolving merge conflicts (`git-conflicts`)
- [x] Remotes, push, pull and GitHub (`git-remotes-github`)
- [x] Pull requests and team workflows (`git-prs-workflows`)
- [x] Undoing things: restore, reset, revert and rebase (`git-undo-history`)
- [x] GitHub Actions basics (`git-actions`)

### SQL and databases

- [x] SELECT, WHERE and sorting (`sql-select-filter`)
- [x] GROUP BY and aggregates (`sql-aggregation`)
- [x] Joins (`sql-joins`)
- [x] Tables, keys and normalization (`sql-design-normalization`)
- [x] Indexes and how queries run (`sql-indexes`)
- [x] Transactions and ACID (`sql-transactions`)

### Basic statistics and linear algebra

- [x] Describing data: mean, variance and distributions (`sl-descriptive`)
- [x] Probability and conditional probability (`sl-probability`)
- [x] Bayes' rule (`sl-bayes`)
- [x] Vectors and matrices (`sl-vectors-matrices`)
- [x] Matrix multiplication and transformations (`sl-matrix-ops`)
- [x] Eigenvalues and dimensionality, intuitively (`sl-eigen`)
- [x] Derivatives and gradients (`sl-gradients`)

### Building APIs (such as FastAPI) *(added)*

- [x] HTTP and REST basics (`api-http-rest`)
- [x] Your first FastAPI endpoint (`api-fastapi-first`)
- [x] Request and response models (`api-validation`)
- [x] Async endpoints and background work (`api-async-endpoints`)
- [x] Errors, authentication and rate limits (`api-errors-auth`)
- [x] Serving an AI feature: streaming and timeouts (`api-serving-ai`)

### Software testing *(added)*

- [x] Unit tests and assertions (`test-unit`)
- [x] Writing tests with pytest (`test-pytest`)
- [x] Fixtures and mocking (`test-fixtures-mocks`)
- [x] Testing AI features with unpredictable outputs (`test-ai-outputs`)
- [x] Running tests automatically (`test-ci`)
- [x] Coverage, edge cases and test-driven development (`test-coverage-tdd`)

### Boss levels

- [x] **Builder:** Build: scale a chat app. Pick load balancing, caching, database and queues to keep a busy app fast and available.
- [x] **Builder:** Build: design an orders database. Choose tables, keys and indexes that keep queries fast without breaking the data.
- [x] **Detective:** Case: the slow query. A page that took a second now takes a minute. Find out why the database slowed down.
- [x] **Detective:** Case: the vanished commit. A teammate's work disappeared after a push. Trace what happened in the Git history.

## 2. Machine learning

Classic machine learning with scikit-learn: models, how to judge them, and the features that feed them.

### Scikit-learn

- [x] The fit and predict API (`sk-estimator-api`)
- [x] Loading data and train/test splits (`sk-data-split`)
- [x] Pipelines and preprocessing (`sk-pipelines`)
- [x] ColumnTransformer for mixed data (`sk-column-transformer`)
- [x] Cross-validation and grid search (`sk-model-selection`)
- [x] Saving and loading models (`sk-persistence`)

### Regression and classification

- [x] Linear regression (`reg-linear`)
- [x] Loss functions and fitting (`reg-loss-fitting`)
- [x] Bias and variance (`reg-bias-variance`)
- [x] Regularization: ridge and lasso (`reg-regularization`)
- [x] Logistic regression (`cls-logistic`)
- [x] k-nearest neighbours, SVMs and Naive Bayes (`cls-knn-svm-nb`)
- [x] Multiclass problems and imbalanced classes (`cls-multiclass-imbalance`)

### Decision trees and random forests

- [x] How a decision tree splits (`tree-splits`)
- [x] Gini, entropy and information gain (`tree-impurity`)
- [x] Depth, pruning and overfitting (`tree-overfitting`)
- [x] Bagging and random forests (`rf-bagging`)
- [x] Feature importance and its limits (`rf-importance`)
- [x] Boosting and gradient-boosted trees (`boosting`)

### Model evaluation

- [x] Train, validation and test sets (`eval-splits`)
- [x] The confusion matrix, precision and recall (`eval-confusion`)
- [x] F1 and decision thresholds (`eval-f1-thresholds`)
- [x] ROC curves and AUC (`eval-roc-auc`)
- [x] Regression metrics: MAE, RMSE and R squared (`eval-regression-metrics`)
- [x] Data leakage (`eval-leakage`)
- [x] Baselines, calibration and drift (`eval-baselines-drift`)

### Feature engineering

- [x] Scaling and transforming numeric features (`fe-numeric`)
- [x] Encoding categories (`fe-categorical`)
- [x] Handling missing values (`fe-missing`)
- [x] Features from text and dates (`fe-text-dates`)
- [x] Feature selection (`fe-selection`)
- [x] Interactions and domain features (`fe-interactions`)

### Negative sampling

- [x] Why negative examples matter (`ns-why`)
- [x] Skip-gram and negative sampling (`ns-skipgram`)
- [x] How negatives are chosen (`ns-distribution`)
- [x] Contrastive learning and InfoNCE (`ns-contrastive`)
- [x] Hard negatives (`ns-hard-negatives`)
- [x] Negatives in embedding and retrieval training (`ns-retrieval`)

### Boss levels

- [x] **Builder:** Build: a fraud detection pipeline. Choose features, a model and a metric for a problem where fraud is rare.
- [x] **Builder:** Build: tune a random forest. Set the forest's knobs to balance underfitting, overfitting and training time.
- [x] **Detective:** Case 7: the 99% model. A churn model scored 99% in testing and 61% in real life.
- [x] **Detective:** Case: the model that never flags fraud. Accuracy looks excellent, yet no fraud is ever caught.

## 3. Deep learning

Neural networks from the ground up, then CNNs, RNNs and computer vision.

### Neural networks

- [x] From a neuron to a layer (`nn-neuron-layer`)
- [x] Activation functions (`nn-activations`)
- [x] The forward pass and the loss (`nn-forward-loss`)
- [x] Backpropagation and the chain rule (`nn-backprop`)
- [x] Gradient descent and learning rates (`nn-gradient-descent`)
- [x] Optimizers: SGD, momentum and Adam (`nn-optimizers`)
- [x] Initialization and batch normalization (`nn-init-batchnorm`)
- [x] Regularization: dropout and weight decay (`nn-regularization`)

### TensorFlow and PyTorch

- [x] Tensors and shapes (`fw-tensors`)
- [x] Automatic differentiation (`fw-autograd`)
- [x] A model in PyTorch (`fw-pytorch-model`)
- [x] The training loop (`fw-training-loop`)
- [x] The same model in TensorFlow and Keras (`fw-tensorflow-keras`)
- [x] PyTorch versus TensorFlow: choosing (`fw-compare`)

### CNNs and RNNs

- [x] Convolutions and filters (`cnn-convolution`)
- [x] Pooling, padding and stacking layers (`cnn-pooling-stacking`)
- [x] Classic architectures, from LeNet to ResNet (`cnn-architectures`)
- [x] Sequences and recurrent networks (`rnn-sequences`)
- [x] LSTM and GRU (`rnn-lstm-gru`)
- [x] Attention (`seq-attention`)
- [x] The transformer block (`seq-transformer`)

### Computer vision basics

- [x] Images as numbers (`cv-images`)
- [x] Data augmentation (`cv-augmentation`)
- [x] Transfer learning (`cv-transfer`)
- [x] Detection and segmentation (`cv-detection-segmentation`)
- [x] Vision metrics: IoU and mAP (`cv-metrics`)
- [x] Vision models in production (`cv-production`)

### Boss levels

- [x] **Builder:** Build: design an image classifier. Stack convolution, pooling and regularization layers within an accuracy, size and speed budget.
- [x] **Builder:** Build: choose a training recipe. Pick learning rate, batch size and optimizer so training converges without wasting compute.
- [x] **Detective:** Case: the loss that won't move. Training runs, but the loss stays flat or blows up. Find the setting at fault.
- [x] **Detective:** Case: great in training, wrong in production. A vision model that tested well fails on live images. Compare the two pipelines.

## 4. Generative AI

How large language models work and how to build with them: prompts, embeddings, RAG and fine-tuning.

### LLM fundamentals

- [x] Tokens and tokenization (`llm-tokens`)
- [x] Next-token prediction (`llm-next-token`)
- [x] Attention and the transformer (`llm-attention-transformer`)
- [x] Context windows, temperature and sampling (`llm-context-sampling`)
- [x] Pretraining, instruction tuning and RLHF (`llm-training-stages`)
- [x] Scaling laws (`llm-scaling`)
- [x] Making models fast: FlashAttention and friends (`llm-efficiency`)
- [x] Hallucination and other limits (`llm-limits`)

### Prompt engineering techniques (for back-end development)

- [x] Basic prompt structure (`pe-structure`)
- [x] Being clear and direct (`pe-clear-direct`)
- [x] Assigning roles (`pe-roles`)
- [x] Separating data from instructions (`pe-data-instructions`)
- [x] Formatting output and prefilling the answer (`pe-format-prefill`)
- [x] Thinking step by step (`pe-reasoning`)
- [x] Few-shot examples (`pe-few-shot`)
- [x] Avoiding hallucinations and chaining prompts (`pe-hallucinations-chaining`)
- [x] Structured outputs with Pydantic and Instructor (`pe-structured-output`)
- [x] A map of prompting techniques (`pe-taxonomy`)

### Embeddings and vector databases

- [x] What an embedding is (`emb-what`)
- [x] Similarity: cosine, dot product and distance (`emb-similarity`)
- [x] Choosing an embedding model (`emb-models`)
- [x] Vector search and HNSW (`vdb-hnsw`)
- [x] Metadata filtering and hybrid search (`vdb-hybrid-filtering`)
- [x] Quantization and memory (`vdb-quantization`)
- [x] Operating a vector database (`vdb-operations`)

### RAG architecture (simple and complex RAG)

- [x] Simple RAG, end to end (`rag-simple`)
- [x] Chunking strategies (`rag-chunking`)
- [x] Retrieval and reranking (`rag-retrieval-rerank`)
- [x] Query transformation and HyDE (`rag-query-transform`)
- [x] Fusion and hybrid retrieval (`rag-fusion-hybrid`)
- [x] Context enrichment and compression (`rag-context-compression`)
- [x] Adaptive, Self-RAG and corrective RAG (`rag-adaptive-self-crag`)
- [x] GraphRAG (`rag-graph`)
- [x] Multimodal and structured-data RAG (`rag-multimodal-structured`)

### Fine-tuning concepts

- [x] Prompting, RAG or fine-tuning? (`ft-when`)
- [x] Preparing fine-tuning data (`ft-data`)
- [x] Full fine-tuning versus parameter-efficient methods (`ft-full-vs-peft`)
- [x] LoRA (`ft-lora`)
- [x] QLoRA and quantization (`ft-qlora`)
- [x] Preference tuning and DPO (`ft-dpo`)
- [x] Running and evaluating a fine-tune (`ft-tools-eval`)

### RAG evaluation: chunks, overlap and other standards

- [x] The RAG triad: what to measure (`reval-triad`)
- [x] Retrieval metrics: precision, recall and MRR (`reval-retrieval-metrics`)
- [x] Choosing chunk size (`reval-chunk-size`)
- [x] Why chunks overlap (`chunk-overlap`)
- [x] RAGAS: faithfulness, relevancy and context metrics (`reval-ragas`)
- [x] LLM-as-judge and its pitfalls (`reval-llm-judge`)
- [x] Building an evaluation dataset (`reval-datasets`)
- [x] Evaluating in production (`reval-production`)

### Boss levels

- [x] **Builder:** Build: support chatbot. Design a RAG pipeline for a large company's support documents.
- [x] **Builder:** Build: prompt, RAG or fine-tune?. Choose how to adapt a model to a task within accuracy, cost and freshness goals.
- [x] **Detective:** Case: the chatbot invented a policy. A RAG bot confidently quoted a refund policy that does not exist.
- [x] **Detective:** Case: the answer was in the documents. The answer exists in the knowledge base, but the bot says it does not know.

## 5. AI agents and MCP

Agents that plan and use tools, and how they work together through protocols such as MCP.

### Agentic AI and AI agents

- [x] What makes something an agent (`ag-what`)
- [x] Workflows versus agents (`ag-workflows-vs-agents`)
- [x] The ReAct loop (`ag-react`)
- [x] Planning and memory (`ag-planning-memory`)
- [x] Reflection and self-correction (`ag-reflection`)
- [x] Frameworks: LangGraph and Microsoft Agent Framework (`ag-frameworks`)
- [x] Guardrails, cost and failure modes (`ag-safety`)

### Multi-agent systems

- [x] Why more than one agent (`ma-why`)
- [x] Orchestrator and workers (`ma-orchestrator`)
- [x] Handoffs and routing (`ma-handoffs`)
- [x] Group chat and debate (`ma-group-chat`)
- [x] State graphs (`ma-state-graphs`)
- [x] Coordination failures and evaluation (`ma-failures`)

### Model Context Protocol: what it is, how it works, how to build one

- [x] Why MCP exists (`mcp-why`)
- [x] Hosts, clients and servers (`mcp-architecture`)
- [x] Tools, resources and prompts (`mcp-primitives`)
- [x] Transports and the message flow (`mcp-transports`)
- [x] Building a server with the Python SDK (`mcp-build-server`)
- [x] Testing with the MCP Inspector (`mcp-inspector`)
- [x] Reading the reference servers (`mcp-reference-servers`)
- [x] Security and permissions (`mcp-security`)

### Tool calling

- [x] What tool calling is (`tc-what`)
- [x] Writing tool schemas (`tc-schemas`)
- [x] The tool-calling loop (`tc-loop`)
- [x] Errors, retries and validation (`tc-errors`)
- [x] Parallel and multi-step calls (`tc-parallel-multistep`)
- [x] Choosing the right API (`tc-choosing-apis`)

### Workflow automation

- [x] Triggers, steps and actions (`wf-triggers-steps`)
- [x] Chaining and routing model steps (`wf-chaining-routing`)
- [x] Human-in-the-loop approvals (`wf-human-in-loop`)
- [x] Durable execution and retries (`wf-durable-execution`)
- [x] Integrating with business tools (`wf-integrations`)
- [x] Monitoring and cost control (`wf-monitoring-cost`)

### Boss levels

- [x] **Builder:** Build: a tool-using support agent. Choose tools, limits and guardrails so an agent solves tickets safely and cheaply.
- [x] **Builder:** Build: design an MCP server. Decide which tools, resources and prompts a server exposes, and how it is secured.
- [x] **Detective:** Case: the agent that never stops. An agent keeps calling tools in circles and burns through its budget.
- [x] **Detective:** Case: the tool result that gave orders. A web page told the agent what to do. Find how the instruction got in.

## 6. Cloud and enterprise

Shipping AI safely on Azure and AWS: security, governance, deployment and monitoring.

### Azure OpenAI

- [x] Resources, deployments and endpoints (`ao-resources-deployments`)
- [x] Calling Azure OpenAI from code (`ao-calling`)
- [x] API keys versus managed identity (`ao-auth`)
- [x] Quotas, throttling and retries (`ao-quota-throttling`)
- [x] Content filtering (`ao-content-filters`)
- [x] Answering from your data with Azure AI Search (`ao-your-data`)
- [x] Cost and model choice (`ao-cost-models`)

### AWS Bedrock

- [x] Foundation models on Bedrock (`br-models`)
- [x] The Invoke and Converse APIs (`br-invoke-converse`)
- [x] Knowledge bases (`br-knowledge-bases`)
- [x] Bedrock Agents and action groups (`br-agents`)
- [x] Guardrails (`br-guardrails`)
- [x] Customizing models (`br-customization`)

### Azure AI Foundry (now called Microsoft Foundry)

- [x] What Foundry is (`fd-what`)
- [x] The Foundry resource and projects (`fd-resource-model`)
- [x] Foundry Agent Service (`fd-agent-service`)
- [x] The model catalog and deployments (`fd-model-catalog`)
- [x] A reference architecture (`fd-reference-architecture`)
- [x] Evaluation and observability (`fd-evaluation-observability`)

### Security and governance

- [x] The OWASP Top 10 for LLM applications (`sg-owasp-llm`)
- [x] Prompt injection and jailbreaks (`sg-prompt-injection`)
- [x] Data privacy and personal data (`sg-privacy-pii`)
- [x] Identity, secrets and private networking (`sg-identity-network`)
- [x] Content safety and Prompt Shields (`sg-content-safety`)
- [x] The NIST AI Risk Management Framework (`sg-nist-rmf`)
- [x] Governance: policies, audit and ownership (`sg-governance`)
- [x] Responsible AI practices (`sg-responsible-ai`)

### Deployment from DEV to PROD, and monitoring

- [x] DEV, TEST and PROD environments (`dm-environments`)
- [x] Infrastructure as code (`dm-iac`)
- [x] CI/CD for AI apps (`dm-cicd`)
- [x] Versioning prompts, models and data (`dm-versioning`)
- [x] Evaluation gates before release (`dm-eval-gates`)
- [x] Logging, tracing and metrics (`dm-observability`)
- [x] Cost control and AI gateways (`dm-cost-gateway`)
- [x] Incidents, rollback and drift (`dm-incidents-drift`)

### Copilot Studio

- [x] What Copilot Studio is (`cs-what`)
- [x] Topics, triggers and generative answers (`cs-topics-generative`)
- [x] Knowledge sources (`cs-knowledge`)
- [x] Actions and connectors (`cs-actions-connectors`)
- [x] Publishing channels and governance (`cs-publishing-governance`)
- [x] Copilot Studio versus code-first agents (`cs-vs-code`)

### Containers (such as Docker) *(added)*

- [x] Containers versus virtual machines (`ct-what`)
- [x] Writing a Dockerfile (`ct-dockerfile`)
- [x] Images, layers and caching (`ct-images-layers`)
- [x] Docker Compose for multi-service apps (`ct-compose`)
- [x] Configuration, secrets and GPUs (`ct-config-secrets-gpu`)
- [x] Deploying containers to the cloud (`ct-deploy`)

### Boss levels

- [x] **Builder:** Build: from DEV to PROD. Design a release pipeline for an AI app with gates, monitoring and rollback.
- [x] **Builder:** Build: a secure AI platform. Choose identity, network, content safety and resource layout for an enterprise deployment.
- [x] **Detective:** Case: the surprise bill. Last month's AI cost tripled overnight. Follow the usage back to its source.
- [x] **Detective:** Case: the key in the repository. An API key turned up where it should not be. Work out how, and what to do.
