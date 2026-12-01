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

- [ ] Big-O: how algorithms scale (`dsa-complexity`)
- [ ] Arrays, linked lists and hash tables (`dsa-arrays-lists-hash`)
- [ ] Stacks, queues and heaps (`dsa-stacks-queues-heaps`)
- [ ] Trees and graphs (`dsa-trees-graphs`)
- [ ] BFS, DFS and shortest paths (`dsa-graph-search`)
- [ ] Sorting and searching (`dsa-sorting-searching`)
- [ ] Recursion and dynamic programming (`dsa-recursion-dp`)

### System architecture

- [ ] Performance, scalability, latency and throughput (`sa-scalability`)
- [ ] Availability versus consistency (`sa-consistency-availability`)
- [ ] Load balancers, reverse proxies and CDNs (`sa-load-balancing-cdn`)
- [ ] Caching strategies (`sa-caching`)
- [ ] Database scaling: replication and sharding (`sa-database-scaling`)
- [ ] Queues, async work and service communication (`sa-async-communication`)
- [ ] Domain model, repository and service layer (`sa-clean-architecture`)

### Git, git branching and GitHub

- [ ] Commits and the three areas of Git (`git-basics`)
- [ ] Branches and merging (`git-branching`)
- [ ] Resolving merge conflicts (`git-conflicts`)
- [ ] Remotes, push, pull and GitHub (`git-remotes-github`)
- [ ] Pull requests and team workflows (`git-prs-workflows`)
- [ ] Undoing things: restore, reset, revert and rebase (`git-undo-history`)
- [ ] GitHub Actions basics (`git-actions`)

### SQL and databases

- [ ] SELECT, WHERE and sorting (`sql-select-filter`)
- [ ] GROUP BY and aggregates (`sql-aggregation`)
- [ ] Joins (`sql-joins`)
- [ ] Tables, keys and normalization (`sql-design-normalization`)
- [ ] Indexes and how queries run (`sql-indexes`)
- [ ] Transactions and ACID (`sql-transactions`)

### Basic statistics and linear algebra

- [ ] Describing data: mean, variance and distributions (`sl-descriptive`)
- [ ] Probability and conditional probability (`sl-probability`)
- [ ] Bayes' rule (`sl-bayes`)
- [ ] Vectors and matrices (`sl-vectors-matrices`)
- [ ] Matrix multiplication and transformations (`sl-matrix-ops`)
- [ ] Eigenvalues and dimensionality, intuitively (`sl-eigen`)
- [ ] Derivatives and gradients (`sl-gradients`)

### Building APIs (such as FastAPI) *(added)*

- [ ] HTTP and REST basics (`api-http-rest`)
- [ ] Your first FastAPI endpoint (`api-fastapi-first`)
- [ ] Request and response models (`api-validation`)
- [ ] Async endpoints and background work (`api-async-endpoints`)
- [ ] Errors, authentication and rate limits (`api-errors-auth`)
- [ ] Serving an AI feature: streaming and timeouts (`api-serving-ai`)

### Software testing *(added)*

- [ ] Unit tests and assertions (`test-unit`)
- [ ] Writing tests with pytest (`test-pytest`)
- [ ] Fixtures and mocking (`test-fixtures-mocks`)
- [ ] Testing AI features with unpredictable outputs (`test-ai-outputs`)
- [ ] Running tests automatically (`test-ci`)
- [ ] Coverage, edge cases and test-driven development (`test-coverage-tdd`)

### Boss levels

- [ ] **Builder:** Build: scale a chat app. Pick load balancing, caching, database and queues to keep a busy app fast and available.
- [ ] **Builder:** Build: design an orders database. Choose tables, keys and indexes that keep queries fast without breaking the data.
- [ ] **Detective:** Case: the slow query. A page that took a second now takes a minute. Find out why the database slowed down.
- [ ] **Detective:** Case: the vanished commit. A teammate's work disappeared after a push. Trace what happened in the Git history.

## 2. Machine learning

Classic machine learning with scikit-learn: models, how to judge them, and the features that feed them.

### Scikit-learn

- [ ] The fit and predict API (`sk-estimator-api`)
- [ ] Loading data and train/test splits (`sk-data-split`)
- [ ] Pipelines and preprocessing (`sk-pipelines`)
- [ ] ColumnTransformer for mixed data (`sk-column-transformer`)
- [ ] Cross-validation and grid search (`sk-model-selection`)
- [ ] Saving and loading models (`sk-persistence`)

### Regression and classification

- [ ] Linear regression (`reg-linear`)
- [ ] Loss functions and fitting (`reg-loss-fitting`)
- [ ] Bias and variance (`reg-bias-variance`)
- [ ] Regularization: ridge and lasso (`reg-regularization`)
- [ ] Logistic regression (`cls-logistic`)
- [ ] k-nearest neighbours, SVMs and Naive Bayes (`cls-knn-svm-nb`)
- [ ] Multiclass problems and imbalanced classes (`cls-multiclass-imbalance`)

### Decision trees and random forests

- [ ] How a decision tree splits (`tree-splits`)
- [ ] Gini, entropy and information gain (`tree-impurity`)
- [ ] Depth, pruning and overfitting (`tree-overfitting`)
- [ ] Bagging and random forests (`rf-bagging`)
- [ ] Feature importance and its limits (`rf-importance`)
- [ ] Boosting and gradient-boosted trees (`boosting`)

### Model evaluation

- [ ] Train, validation and test sets (`eval-splits`)
- [ ] The confusion matrix, precision and recall (`eval-confusion`)
- [ ] F1 and decision thresholds (`eval-f1-thresholds`)
- [ ] ROC curves and AUC (`eval-roc-auc`)
- [ ] Regression metrics: MAE, RMSE and R squared (`eval-regression-metrics`)
- [ ] Data leakage (`eval-leakage`)
- [ ] Baselines, calibration and drift (`eval-baselines-drift`)

### Feature engineering

- [ ] Scaling and transforming numeric features (`fe-numeric`)
- [ ] Encoding categories (`fe-categorical`)
- [ ] Handling missing values (`fe-missing`)
- [ ] Features from text and dates (`fe-text-dates`)
- [ ] Feature selection (`fe-selection`)
- [ ] Interactions and domain features (`fe-interactions`)

### Negative sampling

- [ ] Why negative examples matter (`ns-why`)
- [ ] Skip-gram and negative sampling (`ns-skipgram`)
- [ ] How negatives are chosen (`ns-distribution`)
- [ ] Contrastive learning and InfoNCE (`ns-contrastive`)
- [ ] Hard negatives (`ns-hard-negatives`)
- [ ] Negatives in embedding and retrieval training (`ns-retrieval`)

### Boss levels

- [ ] **Builder:** Build: a fraud detection pipeline. Choose features, a model and a metric for a problem where fraud is rare.
- [ ] **Builder:** Build: tune a random forest. Set the forest's knobs to balance underfitting, overfitting and training time.
- [x] **Detective:** Case 7: the 99% model. A churn model scored 99% in testing and 61% in real life.
- [ ] **Detective:** Case: the model that never flags fraud. Accuracy looks excellent, yet no fraud is ever caught.

## 3. Deep learning

Neural networks from the ground up, then CNNs, RNNs and computer vision.

### Neural networks

- [ ] From a neuron to a layer (`nn-neuron-layer`)
- [ ] Activation functions (`nn-activations`)
- [ ] The forward pass and the loss (`nn-forward-loss`)
- [ ] Backpropagation and the chain rule (`nn-backprop`)
- [ ] Gradient descent and learning rates (`nn-gradient-descent`)
- [ ] Optimizers: SGD, momentum and Adam (`nn-optimizers`)
- [ ] Initialization and batch normalization (`nn-init-batchnorm`)
- [ ] Regularization: dropout and weight decay (`nn-regularization`)

### TensorFlow and PyTorch

- [ ] Tensors and shapes (`fw-tensors`)
- [ ] Automatic differentiation (`fw-autograd`)
- [ ] A model in PyTorch (`fw-pytorch-model`)
- [ ] The training loop (`fw-training-loop`)
- [ ] The same model in TensorFlow and Keras (`fw-tensorflow-keras`)
- [ ] PyTorch versus TensorFlow: choosing (`fw-compare`)

### CNNs and RNNs

- [ ] Convolutions and filters (`cnn-convolution`)
- [ ] Pooling, padding and stacking layers (`cnn-pooling-stacking`)
- [ ] Classic architectures, from LeNet to ResNet (`cnn-architectures`)
- [ ] Sequences and recurrent networks (`rnn-sequences`)
- [ ] LSTM and GRU (`rnn-lstm-gru`)
- [ ] Attention (`seq-attention`)
- [ ] The transformer block (`seq-transformer`)

### Computer vision basics

- [ ] Images as numbers (`cv-images`)
- [ ] Data augmentation (`cv-augmentation`)
- [ ] Transfer learning (`cv-transfer`)
- [ ] Detection and segmentation (`cv-detection-segmentation`)
- [ ] Vision metrics: IoU and mAP (`cv-metrics`)
- [ ] Vision models in production (`cv-production`)

### Boss levels

- [ ] **Builder:** Build: design an image classifier. Stack convolution, pooling and regularization layers within an accuracy, size and speed budget.
- [ ] **Builder:** Build: choose a training recipe. Pick learning rate, batch size and optimizer so training converges without wasting compute.
- [ ] **Detective:** Case: the loss that won't move. Training runs, but the loss stays flat or blows up. Find the setting at fault.
- [ ] **Detective:** Case: great in training, wrong in production. A vision model that tested well fails on live images. Compare the two pipelines.

## 4. Generative AI

How large language models work and how to build with them: prompts, embeddings, RAG and fine-tuning.

### LLM fundamentals

- [ ] Tokens and tokenization (`llm-tokens`)
- [ ] Next-token prediction (`llm-next-token`)
- [ ] Attention and the transformer (`llm-attention-transformer`)
- [ ] Context windows, temperature and sampling (`llm-context-sampling`)
- [ ] Pretraining, instruction tuning and RLHF (`llm-training-stages`)
- [ ] Scaling laws (`llm-scaling`)
- [ ] Making models fast: FlashAttention and friends (`llm-efficiency`)
- [ ] Hallucination and other limits (`llm-limits`)

### Prompt engineering techniques (for back-end development)

- [ ] Basic prompt structure (`pe-structure`)
- [ ] Being clear and direct (`pe-clear-direct`)
- [ ] Assigning roles (`pe-roles`)
- [ ] Separating data from instructions (`pe-data-instructions`)
- [ ] Formatting output and prefilling the answer (`pe-format-prefill`)
- [ ] Thinking step by step (`pe-reasoning`)
- [ ] Few-shot examples (`pe-few-shot`)
- [ ] Avoiding hallucinations and chaining prompts (`pe-hallucinations-chaining`)
- [ ] Structured outputs with Pydantic and Instructor (`pe-structured-output`)
- [ ] A map of prompting techniques (`pe-taxonomy`)

### Embeddings and vector databases

- [ ] What an embedding is (`emb-what`)
- [ ] Similarity: cosine, dot product and distance (`emb-similarity`)
- [ ] Choosing an embedding model (`emb-models`)
- [ ] Vector search and HNSW (`vdb-hnsw`)
- [ ] Metadata filtering and hybrid search (`vdb-hybrid-filtering`)
- [ ] Quantization and memory (`vdb-quantization`)
- [ ] Operating a vector database (`vdb-operations`)

### RAG architecture (simple and complex RAG)

- [ ] Simple RAG, end to end (`rag-simple`)
- [ ] Chunking strategies (`rag-chunking`)
- [ ] Retrieval and reranking (`rag-retrieval-rerank`)
- [ ] Query transformation and HyDE (`rag-query-transform`)
- [ ] Fusion and hybrid retrieval (`rag-fusion-hybrid`)
- [ ] Context enrichment and compression (`rag-context-compression`)
- [ ] Adaptive, Self-RAG and corrective RAG (`rag-adaptive-self-crag`)
- [ ] GraphRAG (`rag-graph`)
- [ ] Multimodal and structured-data RAG (`rag-multimodal-structured`)

### Fine-tuning concepts

- [ ] Prompting, RAG or fine-tuning? (`ft-when`)
- [ ] Preparing fine-tuning data (`ft-data`)
- [ ] Full fine-tuning versus parameter-efficient methods (`ft-full-vs-peft`)
- [ ] LoRA (`ft-lora`)
- [ ] QLoRA and quantization (`ft-qlora`)
- [ ] Preference tuning and DPO (`ft-dpo`)
- [ ] Running and evaluating a fine-tune (`ft-tools-eval`)

### RAG evaluation: chunks, overlap and other standards

- [ ] The RAG triad: what to measure (`reval-triad`)
- [ ] Retrieval metrics: precision, recall and MRR (`reval-retrieval-metrics`)
- [ ] Choosing chunk size (`reval-chunk-size`)
- [x] Why chunks overlap (`chunk-overlap`)
- [ ] RAGAS: faithfulness, relevancy and context metrics (`reval-ragas`)
- [ ] LLM-as-judge and its pitfalls (`reval-llm-judge`)
- [ ] Building an evaluation dataset (`reval-datasets`)
- [ ] Evaluating in production (`reval-production`)

### Boss levels

- [x] **Builder:** Build: support chatbot. Design a RAG pipeline for a large company's support documents.
- [ ] **Builder:** Build: prompt, RAG or fine-tune?. Choose how to adapt a model to a task within accuracy, cost and freshness goals.
- [ ] **Detective:** Case: the chatbot invented a policy. A RAG bot confidently quoted a refund policy that does not exist.
- [ ] **Detective:** Case: the answer was in the documents. The answer exists in the knowledge base, but the bot says it does not know.

## 5. AI agents and MCP

Agents that plan and use tools, and how they work together through protocols such as MCP.

### Agentic AI and AI agents

- [ ] What makes something an agent (`ag-what`)
- [ ] Workflows versus agents (`ag-workflows-vs-agents`)
- [ ] The ReAct loop (`ag-react`)
- [ ] Planning and memory (`ag-planning-memory`)
- [ ] Reflection and self-correction (`ag-reflection`)
- [ ] Frameworks: LangGraph and Microsoft Agent Framework (`ag-frameworks`)
- [ ] Guardrails, cost and failure modes (`ag-safety`)

### Multi-agent systems

- [ ] Why more than one agent (`ma-why`)
- [ ] Orchestrator and workers (`ma-orchestrator`)
- [ ] Handoffs and routing (`ma-handoffs`)
- [ ] Group chat and debate (`ma-group-chat`)
- [ ] State graphs (`ma-state-graphs`)
- [ ] Coordination failures and evaluation (`ma-failures`)

### Model Context Protocol: what it is, how it works, how to build one

- [ ] Why MCP exists (`mcp-why`)
- [ ] Hosts, clients and servers (`mcp-architecture`)
- [ ] Tools, resources and prompts (`mcp-primitives`)
- [ ] Transports and the message flow (`mcp-transports`)
- [ ] Building a server with the Python SDK (`mcp-build-server`)
- [ ] Testing with the MCP Inspector (`mcp-inspector`)
- [ ] Reading the reference servers (`mcp-reference-servers`)
- [ ] Security and permissions (`mcp-security`)

### Tool calling

- [ ] What tool calling is (`tc-what`)
- [ ] Writing tool schemas (`tc-schemas`)
- [ ] The tool-calling loop (`tc-loop`)
- [ ] Errors, retries and validation (`tc-errors`)
- [ ] Parallel and multi-step calls (`tc-parallel-multistep`)
- [ ] Choosing the right API (`tc-choosing-apis`)

### Workflow automation

- [ ] Triggers, steps and actions (`wf-triggers-steps`)
- [ ] Chaining and routing model steps (`wf-chaining-routing`)
- [ ] Human-in-the-loop approvals (`wf-human-in-loop`)
- [ ] Durable execution and retries (`wf-durable-execution`)
- [ ] Integrating with business tools (`wf-integrations`)
- [ ] Monitoring and cost control (`wf-monitoring-cost`)

### Boss levels

- [ ] **Builder:** Build: a tool-using support agent. Choose tools, limits and guardrails so an agent solves tickets safely and cheaply.
- [ ] **Builder:** Build: design an MCP server. Decide which tools, resources and prompts a server exposes, and how it is secured.
- [ ] **Detective:** Case: the agent that never stops. An agent keeps calling tools in circles and burns through its budget.
- [ ] **Detective:** Case: the tool result that gave orders. A web page told the agent what to do. Find how the instruction got in.

## 6. Cloud and enterprise

Shipping AI safely on Azure and AWS: security, governance, deployment and monitoring.

### Azure OpenAI

- [ ] Resources, deployments and endpoints (`ao-resources-deployments`)
- [ ] Calling Azure OpenAI from code (`ao-calling`)
- [ ] API keys versus managed identity (`ao-auth`)
- [ ] Quotas, throttling and retries (`ao-quota-throttling`)
- [ ] Content filtering (`ao-content-filters`)
- [ ] Answering from your data with Azure AI Search (`ao-your-data`)
- [ ] Cost and model choice (`ao-cost-models`)

### AWS Bedrock

- [ ] Foundation models on Bedrock (`br-models`)
- [ ] The Invoke and Converse APIs (`br-invoke-converse`)
- [ ] Knowledge bases (`br-knowledge-bases`)
- [ ] Bedrock Agents and action groups (`br-agents`)
- [ ] Guardrails (`br-guardrails`)
- [ ] Customizing models (`br-customization`)

### Azure AI Foundry (now called Microsoft Foundry)

- [ ] What Foundry is (`fd-what`)
- [ ] The Foundry resource and projects (`fd-resource-model`)
- [ ] Foundry Agent Service (`fd-agent-service`)
- [ ] The model catalog and deployments (`fd-model-catalog`)
- [ ] A reference architecture (`fd-reference-architecture`)
- [ ] Evaluation and observability (`fd-evaluation-observability`)

### Security and governance

- [ ] The OWASP Top 10 for LLM applications (`sg-owasp-llm`)
- [ ] Prompt injection and jailbreaks (`sg-prompt-injection`)
- [ ] Data privacy and personal data (`sg-privacy-pii`)
- [ ] Identity, secrets and private networking (`sg-identity-network`)
- [ ] Content safety and Prompt Shields (`sg-content-safety`)
- [ ] The NIST AI Risk Management Framework (`sg-nist-rmf`)
- [ ] Governance: policies, audit and ownership (`sg-governance`)
- [ ] Responsible AI practices (`sg-responsible-ai`)

### Deployment from DEV to PROD, and monitoring

- [ ] DEV, TEST and PROD environments (`dm-environments`)
- [ ] Infrastructure as code (`dm-iac`)
- [ ] CI/CD for AI apps (`dm-cicd`)
- [ ] Versioning prompts, models and data (`dm-versioning`)
- [ ] Evaluation gates before release (`dm-eval-gates`)
- [ ] Logging, tracing and metrics (`dm-observability`)
- [ ] Cost control and AI gateways (`dm-cost-gateway`)
- [ ] Incidents, rollback and drift (`dm-incidents-drift`)

### Copilot Studio

- [ ] What Copilot Studio is (`cs-what`)
- [ ] Topics, triggers and generative answers (`cs-topics-generative`)
- [ ] Knowledge sources (`cs-knowledge`)
- [ ] Actions and connectors (`cs-actions-connectors`)
- [ ] Publishing channels and governance (`cs-publishing-governance`)
- [ ] Copilot Studio versus code-first agents (`cs-vs-code`)

### Containers (such as Docker) *(added)*

- [ ] Containers versus virtual machines (`ct-what`)
- [ ] Writing a Dockerfile (`ct-dockerfile`)
- [ ] Images, layers and caching (`ct-images-layers`)
- [ ] Docker Compose for multi-service apps (`ct-compose`)
- [ ] Configuration, secrets and GPUs (`ct-config-secrets-gpu`)
- [ ] Deploying containers to the cloud (`ct-deploy`)

### Boss levels

- [ ] **Builder:** Build: from DEV to PROD. Design a release pipeline for an AI app with gates, monitoring and rollback.
- [ ] **Builder:** Build: a secure AI platform. Choose identity, network, content safety and resource layout for an enterprise deployment.
- [ ] **Detective:** Case: the surprise bill. Last month's AI cost tripled overnight. Follow the usage back to its source.
- [ ] **Detective:** Case: the key in the repository. An API key turned up where it should not be. Work out how, and what to do.
