---
title: "Visual Machine Learning"
tags: ["machine learning", "threejs", "typescript", "visualization"]
published: true
date: "2026-12-29T21:18:00Z"
---

I've been working on a new project called [Visual-Machine-Learning](https://visual-machine-learning.netlify.app) (**VML // CAD-1**), an interactive 3D machine learning dashboard styled like a 1980s vector CAD workstation.

[![VML // CAD-1 training a character-level language model in 3D](./vml-cad1.png)](https://visual-machine-learning.netlify.app)

Everything runs directly in the browser in TypeScript and [Three.js](https://threejs.org)—no Python backend, external model servers, or pre-baked animations. By default it trains a small character-level language model live on an isometric drafting grid, showing embeddings, hidden activations, weight links, a moving corpus stream, and generated text samples updating step by step.

A few things you can do on the stage:

- **Hot-swap pipeline components:** The `STAGE // PIPELINE` panel lets you swap optimizers (`SGD`, `Momentum`, `RMSProp`, `Adam`), activation functions (`tanh`, `ReLU`, `GELU`), learning-rate schedules (including a UCB1 bandit), weight initializations, corpora, and live 3D embedding probes (`PCA / SVD`, `k-Means / GMM`, `Logistic / Softmax`, `SVM Kernels`) while training is running.
- **Explore other architectures and environments:** Switch the core model or open the sandbox to run a causal self-attention Transformer, Tiny CNN, MLP Fold, VAE, 3D optimizer loss-surface races, decision trees, `k`-NN / DBSCAN, multi-armed bandits, and GridWorld reinforcement learning.
- **Run swap duels and work orders:** Hot-swapping a component forks a ghost baseline run in the background for 120 steps and scores both on held-out examples, with a ten-mission `WORK ORDERS` campaign and matchup history saved in `localStorage`.

You can try it out live at [visual-machine-learning.netlify.app](https://visual-machine-learning.netlify.app), or check out the source on [GitHub](https://github.com/codegard1/Visual-Machine-Learning).
