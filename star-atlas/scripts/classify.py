"""Public repository metadata -> one or more transparent, stable category IDs."""

import re
import unicodedata

CATEGORIES = ("ai", "ml", "agents", "security", "modernisation")

# Ambiguous terms (e.g. "agent", "model", "cloud", "secure", "modern") are
# deliberately excluded. Shorter terms here must be an entire GitHub topic.
TOPICS = {
    "ai": """
        ai aiops artificial-intelligence genai generative-ai agi prompt-engineering
        embeddings llms llm rag llmops ai-tools ai-assistant generative-art-ai
        chatbot chatbots chatgpt openai conversational-ai computer-vision
        vector-search semantic-search vector-database knowledge-graph-rag
        image-generation stable-diffusion multimodal text-to-image text-to-video
        tts stt voice-cloning speech-recognition speech-synthesis machine-translation
        natural-language-processing prompt-tuning text-generation ollama whisper-ai
        llm-inference llm-apps llm-serving ai-coding ai-powered ai-chatbot
        ai-art mllm reinforcement-learning-from-human-feedback
        text-to-speech image-to-text sentiment-analysis summarization
        text-summarization voice-assistant llama-cpp gguf image-captioning
        vector-similarity-search vector-embeddings vector-databases image-to-video
    """,
    "ml": """
        ml machinelearning mlops sklearn keras transformers
        xgboost huggingface pytorch tensorflow scikit-learn cvpr neural-networks
        deep-learning nlp gan gans gnn rnn cnn dnn yolo onnx fine-tuning
        gradient-boosting diffusion-models random-forest classification-algorithms
        anomaly-detection time-series-forecasting face-recognition image-segmentation
        recommendation-system recommender-system text-classification ocr
        reinforcement-learning object-detection computer-vision deepfake
        deepfakes diffusion-model probabilistic-programming recommender-systems
    """,
    "agents": """
        ai-agent ai-agents autonomous-agent autonomous-agents agentic agentic-ai
        multiagent multi-agent multi-agents multi-agent-systems ai-coding-agent
        coding-agents coding-agent mcp model-context-protocol mcp-client mcp-server
        mcp-servers langgraph langchain langchain-agents tool-calling agent-framework
        agent-skills claude-skills claude-code agentic-workflow computer-use
        codex-skills codex-cli claude-code-skills mcp-tools agents-sdk vibe-coding
        llm-agents llm-agent agent-orchestration openai-agents-sdk ai-automation
    """,
    "security": """
        security cyber-security cybersecurity netsec infosec opsec appsec devsecops
        privacy anonymity anonymization authentication authorization oauth oidc
        sso auth jwt rbac iam access-control mfa 2fa tls ssl mtls vpn firewall
        secure-communication zero-trust zerotrust adblock adblocker anti-tracking
        encryption cryptography crypto-library password-manager password-generator
        secrets secret-management secrets-management identity-management
        vulnerability-management security-scanner threat-intelligence security-tools
        malware-analysis forensics pentest pentesting waf siem osint sast dast
        penetration-testing vulnerability-scanner static-application-security-testing
        network-security supply-chain-security ssh-key ssh-keys passkeys
        data-protection owasp cve ctf yubikey webauthn oauth2 saml
        wireguard openvpn cybersecurity-tools endpoint-security data-security
        reverse-engineering network-monitoring hardening digital-forensics
        jsonwebtoken jwt-authentication password-strength
    """,
    "modernisation": """
        app-modernization app-modernisation cloud-native cloudnative cloudfoundry
        kubernetes k8s k3s helm openshift kubectl gitops cicd ci-cd devops
        continuous-deployment continuous-delivery microservices microservice
        service-mesh service-discovery api-gateway microfrontends micro-frontend
        docker-compose containerization containers containerd podman docker-swarm
        devcontainers devcontainer buildpacks serverless faas multicloud
        infrastructure-as-code iac terraform cloudformation pulumi ansible
        distributed-tracing apm opentelemetry refactoring codemod migration-tool
        database-migration database-migrations schema-migration reverse-proxy
        cloud-migration platform-engineering spring-cloud event-driven-architecture
        hexagonal-architecture clean-architecture monolith-to-microservices
        release-automation event-sourcing cqrs
        opentofu cloudnative-computing-foundation dockerfile-generator cncf
        event-streaming distributed-messaging azure-resource-manager
    """,
}
TOPICS = {key: set(value.casefold().split()) for key, value in TOPICS.items()}

# Match words/phrases in the name, topics and description. Normalize separators
# first, so that machine-learning, Machine Learning and machine_learning agree.
PATTERNS = {
    "ai": r"""
        ai | artificial intelligence | generative (?:ai|model[s]?) | genai | llms?
        | language models? | (?:multi ?modal|foundation(?:al)?|moe|vision) models? | generative (?:audio|video|ui)
        | (?:chat|auto|mini)gpt | gpt(?:s|[ ]?[0-9]+[a-z]*) | (?:chat|voice) ?bots?
        | openai | anthropic | claude | mistral ai | gemini (?:[0-9]+|api|cli|model)
        | deepseek | qwen[0-9]* | llama[0-9]* | ollama | hugging ?face | vllm
        | stable diffusion | comfyui | midjourney | llmops | rag | retrieval augmented generation
        | prompt engineering | prompt tuning | (?:text|sentence|word) embeddings?
        | (?:vector|semantic) (?:search|database[s]?|db|store[s]?) | vectorstore
        | text to (?:speech|image|video|sql) | speech to text | speech (?:recognition|synthesis)
        | voice (?:cloning|conversion) | image generation | generative pre ?trained
        | machine translation | inference (?:engine|server|framework) | tts | notebook ?lm
        | machine intelligence | gpt (?:models?|api) | codellama
        | (?:music|speech|video) generation | dall ?e | generate images from
        | vector similarity search | sentence transformers | generative agents?
        | sentiment analysis | text summarization | image captioning | chatglm
        | intelligence artificielle | inteligencia artificial
        | intelligenza artificiale | kunstliche intelligenz
    """,
    "ml": r"""
        ml | machine ?learning | deep ?learning | reinforcement learning | mlops
        | (?:supervised|unsupervised|federated|contrastive|statistical|transfer) learning
        | neural (?:network[s]?|net[s]?) | deep neural | (?:large )?language model training
        | computer vision | natural language processing | nlp | object detection
        | (?:facial|face|handwriting|optical character|image|speech) recognition
        | (?:image|text) (?:segmentation|classification) | (?:recommender|recommendation) systems?
        | gradient boosting | deep nets? | diffusion models? | generative adversarial
        | fine ?tuning(?! windows\b) | (?:model|distributed) training | trained models? | deep reinforcement
        | pytorch | keras | tensorflow | scikit learn | sklearn | xgboost | onnx
        | hugging ?face transformers | (?:vision|pretrained|pre trained) transformers?
        | yolov?[0-9]+ | lightgbm | automl | apprentissage automatique
        | aprendizaje automatico | aprendizado de maquina | apprendimento automatico
        | maschinelles lernen | deepfakes? | image super resolution | neural style | ocr
        | llms? (?:training|inference) | inference (?:engine|framework|library) for (?:[0-9]+ bit )?llms?
        | foundation models? | training and evaluating (?:ai models?|llms?)
        | approximate nearest neighbou?rs | neural rendering | ml frameworks?
    """,
    "agents": r"""
        (?:ai|llm|coding|generative|autonomous|intelligent|browser|developer|gui|web|voice|computer use|software engineering) agents?
        | agentic | agent (?:skills?|orchestration|frameworks?|workflows?|harness|native)
        | codex (?:skills?|cli|plugins?) | skills? (?:catalog )?for codex | smolagents
        | agent (?:engineering|documentation|os|memory|development kit) | vibe coding | kimi cli
        | multi ?agents? | (?:ai|coding|programming|developer) assistants?
        | agent based ai | agents? (?:for|with) (?:llms?|ai|coding)
        | model context protocol | mcp (?:servers?|clients?|tools?|gateway|proxy)
        | claude code | github copilot | openai codex | gemini cli | langgraph
        | langchain | autogpt | babyagi | crewai | openclaw | opencode
        | tool calling | agentes? (?:de )?ia | agents? (?:d )?ia | agenti (?:di )?ia
    """,
    "security": r"""
        (?:cyber|network|cloud|application|software|information|web|computer|container|supply chain) ?security
        | cybersec | infosec | appsec | netsec | devsecops | security (?:tools?|testing|testers?|audits?|scanner[s]?|research(?:ers?)?|checks?|monitoring|analysis|engineering|platform|training|assessments?|automation)
        | vulnerability | vulnerabilities | (?:threat|intrusion|malware|attack) (?:detection|prevention|analysis|intelligence|hunting|protection)
        | (?:digital|computer|network) forensics | incident response | cyber ?defen[cs]e
        | penetration testing | pentest(?:ing)? | ethical hacking | owasp | cves?
        | (?:secret[s]?|password|credential|identity|access) (?:manager[s]?|management|scanning|scanner|vault)
        | zero trust | (?:end to end|e2e) encrypted | encryption | cryptograph(?:y|ic)
        | (?:multi|two) factor authentication | (?:passwordless|user|token) authentication
        | (?:authentication|authorization) (?:framework|library|server|platform|provider|service|solution|middleware|system)
        | access control | single sign on | openid connect | oauth2? | webauthn
        | firewall | anti ?virus | anti ?tracking | privacy (?:focused|first|friendly|oriented)
        | wireguard | openvpn | tailscale | reverse engineering | password (?:recovery|strength)
        | windows security | json ?web ?tokens? | security checklist | osint | dnscrypt
        | role based access | roles and permissions | encrypted dns | policy as code
        | (?:privacy|data leak) protection | private messaging | ad ?blocker | vpn
        | ciberseguridad | seguranca da informacao | sicurezza informatica | cybersecurite
    """,
    "modernisation": r"""
        (?:app(?:lication)?|software|legacy|code|cloud|platform|infrastructure) moderni[sz]ation
        | moderni[sz](?:e|ing) (?:legacy|applications?|apps?|codebases?)
        | cloud ?native | micro ?services? | serverless | cloud migration
        | infrastructure as code | kubernetes | k[38]s | openshift | helm charts?
        | docker (?:compose|swarm|containers?|images?|platform) | container (?:orchestration|runtime|platform|engine|management)
        | containeri[sz](?:ation|ed) | (?:linux|application) containers? | dev ?containers?
        | service (?:mesh|discovery) | api gateway | gitops | ci cd | continuous (?:delivery|deployment)
        | terraform | pulumi | ansible | opentelemetry | distributed tracing | spring cloud
        | (?:database|schema|data|code|application) migrations? | code ?mods? | refactoring
        | micro ?frontends? | event driven architecture | legacy (?:code|applications?|systems?)
        | event streaming platform | docker cheat sheet | container images?
        | dockerfile linter | apache kafka | docker implemented
        | moderni[sz]azione applicativa | modernisation applicative | modernizacion de aplicaciones
    """,
}
# Only ASCII letters and digits are word characters here. This lets "LLM工具"
# and "基于AI" match while keeping "ai" out of words such as "mail".
RULES = {
    key: re.compile(r"\b(?:" + re.sub(r"\s*\|\s*", "|", value.strip()) + r")\b", re.ASCII)
    for key, value in PATTERNS.items()
}
OTHER_SCRIPTS = {
    "ai": "人工智能 人工智慧 大语言模型 大語言模型 大模型 生成式 人工知能 인공지능 нейросеть",
    "ml": "机器学习 機器學習 深度学习 深度學習 神经网络 計算機視覺 计算机视觉 機械学習 深層学習 머신러닝 딥러닝",
    "agents": "智能体 智能體 编程助手 エージェント 에이전트",
    "security": "网络安全 網絡安全 信息安全 資訊安全 安全工具 漏洞扫描 渗透测试 身份认证 密码管理 セキュリティ 보안",
    "modernisation": "云原生 雲原生 微服务 微服務 容器编排 应用现代化 マイクロサービス 마이크로서비스",
}

# Sparse descriptions and generic product names need an explicit fallback.
# These hints never supply star counts or bypass the public search threshold.
HINTS = {
    "ai": """
        abi/screenshot-to-code w-okada/voice-changer lllyasviel/style2paints
        lllyasviel/framepack aaronfeng753/waifu2x-extension-gui alievk/avatarify-python
        humanaigc/animateanyone vaibhavs10/insanely-fast-whisper cumulo-autumn/streamdiffusion
        opendatalab/pdf-extract-kit mikubill/sd-webui-controlnet block/buzz
        mdx-tom/gpt-instruct nikopueringer/corridorkey
        ollama/ollama open-webui/open-webui ggml-org/llama.cpp openai/whisper
        comfyanonymous/comfyui comfy-org/comfyui
        milvus-io/milvus qdrant/qdrant facebookresearch/faiss chroma-core/chroma
        janhq/jan langgenius/dify lm-sys/fastchat lobehub/lobe-chat
        lllyasviel/fooocus xai-org/grok-1 suno-ai/bark black-forest-labs/flux
        hpcaitech/open-sora stanfordnlp/dspy karpathy/llm101n firecrawl/open-lovable
        nagadomi/waifu2x resemble-ai/chatterbox anthropics/rattle
        pgvector/pgvector wide-trace/open-higgsfield shadcn/improve
        chathub-dev/chathub aigc-audio/audiogpt funstory-ai/babeldoc
    """,
    "ml": """
        facebookresearch/fasttext facebookresearch/xformers facebookresearch/demucs
        facebookresearch/vggt dao-ailab/flash-attention verl-project/verl theano/theano
        danielgatis/rembg microsoft/trellis bmaltais/kohya_ss soumith/ganhacks ctgk/prml
        fengdu78/lihang-code openalpr/openalpr state-spaces/mamba fxsjy/jieba
        google/deepdream nvidia/personaplex physical-intelligence/openpi tencentarc/photomaker
        microsoft/trellis.2 hexgrad/kokoro kindxiaoming/pykan cs231n/cs231n.github.io
        microsoft/data-science-for-beginners microsoft/rd-agent statsmodels/statsmodels
        camdavidsonpilon/probabilistic-programming-and-bayesian-methods-for-hackers
        meituan-longcat/longcat-video open-mmlab/mmsegmentation
        jingyaogong/minimind bilibili/gpt-sovits rvc-project/retrieval-based-voice-conversion-webui
        lm-sys/fastchat
        pytorch/pytorch tensorflow/tensorflow scikit-learn/scikit-learn
        huggingface/transformers microsoft/lightgbm opencv/opencv dmlc/xgboost
        ultralytics/ultralytics ultralytics/yolov5 openai/whisper keras-team/keras
        paddlepaddle/paddle apache/mxnet microsoft/deepspeed google/jax jax-ml/jax
        google-deepmind/alphafold deepmind/alphafold ml-explore/mlx ageron/handson-ml2
        ageron/handson-ml3 openai/clip openai/gym openai/baselines google-research/bert
        facebookresearch/segment-anything deepseek-ai/deepseek-v3 deepseek-ai/deepseek-r1
        commaai/openpilot meta-llama/llama meta-llama/llama3 karpathy/nanogpt
        huggingface/sentence-transformers google-deepmind/deepmind-research
        apache/spark google-deepmind/mujoco magenta/magenta openai/math
        twitter/the-algorithm xai-org/x-algorithm meta-llama/codellama
        deepseek-ai/flashmla rudrabha/wav2lip opentalker/sadtalker
        sesameailabs/csm borisdayma/dalle-mini minimax-ai/minimax-h3
        tongyi-mai/z-image openai/shap-e instantx-research/instantid
        facebookresearch/seamless_communication deepseek-ai/deepep
        facebookresearch/nougat google/gnm bmild/nerf
    """,
    "agents": """
        google-research/harness2 andrewyng/openworker andrewyng/context-hub ccusage/ccusage
        cloudflare/cloudflare-os svcvit/awesome-dify-workflow open-slide/open-slide
        chenfei-wu/taskmatrix google-gemini/demolab google/adk-recipes
        abhigyanpatwari/gitnexus microsoft/playwright-cli tobi/qmd slavingia/skills
        neondatabase/electric
        langchain-ai/langchain microsoft/autogen significant-gravitas/autogpt
        openai/codex anthropics/claude-code browser-use/browser-use aider-ai/aider
        nousresearch/hermes-agent n8n-io/n8n cline/cline all-hands-ai/openhands
        openhands/openhands langgenius/dify modelcontextprotocol/servers
        anomalyco/opencode sst/opencode roocodedev/roo-code microsoft/semantic-kernel
        openai/skills cursor/cursor cursor/plugins foundationagents/openmanus
        mattpocock/skills anthropics/financial-services sipeed/picoclaw
        hkuds/cli-anything msitarzewski/agency-agents huggingface/smolagents
        microsoft/omniparser ultraworkers/claw-code yeachan-heo/oh-my-codex
        minimax-ai/skills langchain-ai/open_deep_research contains-studio/agents
        ibelick/ui-skills bytedance/ui-tars bytedance/trae-agent
        android/skills accomplish-ai/coworker cloudflare/computer
    """,
    "security": """
        sonarsource/sonarqube signalapp/signal-ios awslabs/git-secrets virustotal/yara
        sandboxie-plus/sandboxie refirmlabs/binwalk carpedm20/awesome-hacking
        dnspy/dnspy specterops/bloodhound-legacy
        owasp/cheatsheetseries owasp/top10 aquasecurity/trivy hashicorp/vault
        keycloak/keycloak gitleaks/gitleaks infisical/infisical authelia/authelia
        bitwarden/clients bitwarden/server dani-garcia/vaultwarden keepassxreboot/keepassxc
        tailscale/tailscale netbirdio/netbird signalapp/signal-android gorhill/ublock
        caddyserver/certmagic certbot/certbot openssl/openssl auth/auth.js nextauthjs/next-auth
        wazuh/wazuh juanfont/headscale danielmiessler/seclists
        slackhq/nebula brix/crypto-js auth0/node-jsonwebtoken dropbox/zxcvbn open-policy-agent/opa github/codeql
    """,
    "modernisation": """
        anomalyco/sst netflix/eureka netflix/hystrix netflix/chaosmonkey
        grpc-ecosystem/grpc-gateway grpc/grpc-rust rabbitmq/rabbitmq-server
        app-vnext/polly renovatebot/renovate capistrano/capistrano semantic-release/semantic-release
        fastlane/fastlane deployphp/deployer actions/starter-workflows actions/runner-images
        apache/flink spring-projects/spring-framework apache/thrift basecamp/kamal
        iam-veeramalla/aws-devops-zero-to-hero moghtech/komodo unitech/pm2
        microsoft/azuredevopslabs fabric/fabric flagsmith/flagsmith
        sdras/awesome-actions super-linter/super-linter
        kubernetes/kubernetes helm/helm argoproj/argo-cd argoproj/argo-workflows
        dapr/dapr istio/istio kong/kong dotnet-architecture/eshoponcontainers dotnet/eshop
        golang-migrate/migrate pressly/goose ast-grep/ast-grep docker/compose moby/moby
        containers/podman containerd/containerd hashicorp/terraform hashicorp/consul
        traefik/traefik envoyproxy/envoy prometheus/prometheus grafana/grafana
        jenkinsci/jenkins buildpacks/pack spring-projects/spring-boot rancher/rancher
        openrewrite/rewrite k3s-io/k3s vercel/turborepo nrwl/nx
        rectorphp/rector opentofu/opentofu apple/container jesseduffield/lazydocker
        hashicorp/vagrant hashicorp/packer google/cadvisor apache/pulsar grpc/grpc
        azure/azure-quickstart-templates apache/kafka netflix/zuul
        podman-container-tools/skopeo krallin/tini
    """,
}
HINTS = {key: set(value.split()) for key, value in HINTS.items()}


# Reviewed false positives. A delivery format or a privacy slogan can cause a
# topical match even when the project serves a different purpose.
EXCLUDE_TAG = {
    "ai": set("""
        simplifyjobs/summer2027-internships readest/readest jacomyal/sigma.js
        zxwk1998/vue-admin-better faisalman/ua-parser-js johnkerl/miller
    """.split()),
    "ml": set("""
        sharex/sharex ramitsurana/awesome-kubernetes donnemartin/awesome-aws
        simplifyjobs/summer2027-internships gitleaks/gitleaks
    """.split()),
    "agents": {"faisalman/ua-parser-js"},
    "security": set("""
        awesome-selfhosted/awesome-selfhosted home-assistant/core toeverything/affine
        laurent22/joplin logseq/logseq siyuan-note/siyuan zackriya-solutions/meetily
        guillaumemeyer/watermarks-remover super-productivity/super-productivity
        automattic/harper organicmaps/organicmaps carguo/gsyvideoplayer cyan4973/xxhash
        bitcoin/bitcoin aprilnea/openlogi komi-store/komi-store activitywatch/activitywatch
        tyrrrz/youtubedownloader librepods-org/librepods juneyaooo/rea-video
        51bodila/all-uncensored-ai googleworkspace/cli microg/gmscore rehan-remade/universal-modder
    """.split()),
    "modernisation": set("""
        anuraghazra/github-readme-stats githubdaily/githubdaily recommenders-team/recommenders
        nautechsystems/nautilus_trader evil0ctal/douyin_tiktok_download_api wekan/wekan
        itzg/docker-minecraft-server kkkkhazix/aihot hanxi/xiaomusic cotes2020/jekyll-theme-chirpy
        nmap/nmap wtfutil/wtf johnkerl/miller httpie/cli mikefarah/yq rehan-remade/universal-modder
    """.split()),
}


def classify(full_name, description="", topics=()):
    """Return all matching categories. AI includes ML and AI agent tooling."""
    name = full_name.casefold()
    tags = {tag.casefold() for tag in topics or []}
    # Limit noise from long keyword dumps while retaining all explicit topics.
    description = (description or "")[:2048]
    # Ignore URLs: a domain ending in ".ai" alone doesn't establish a match.
    prose = re.sub(r"https?://\S+", " ", description or "", flags=re.I)
    raw = " ".join((name.partition("/")[2], prose, *sorted(tags))).casefold()
    folded = unicodedata.normalize("NFKD", raw)
    folded = "".join(c for c in folded if not unicodedata.combining(c))
    text = re.sub(r"[^a-z0-9]+", " ", folded)
    matches = {
        key for key in CATEGORIES
        if name in HINTS[key] or tags & TOPICS[key] or RULES[key].search(text)
        or any(term in raw for term in OTHER_SCRIPTS[key].split())
    }
    if "ai" in matches and re.search(r"(?<!user )\bagents?\b", text):
        matches.add("agents")
    # Apply exceptions before inferring the parent category.
    matches = {key for key in matches if name not in EXCLUDE_TAG.get(key, ())}
    if matches & {"agents", "ml"}:
        matches.add("ai")
    return [key for key in CATEGORIES if key in matches]
