# Practice Exams

EX280 is a hands-on exam: about 3 hours on a live OpenShift cluster, graded on the cluster's final state, pass mark 210/300 (70%). Red Hat doesn't publish an official practice exam. Its advice is to work through the DO280 course labs and the exam objectives. The three exams below are written in the same style: do them on a practice cluster, not by reading.

## The three practice exams on this site

| Exam | Time | Tasks | Focus | How much help |
|------|------|-------|-------|---------------|
| [Practice exam 1 — Foundations](#exam1) | 3 h | 17 | One task per exam objective: identity provider, RBAC, project creation, quotas, project template, deploy and expose, probes, HPA, storage, ConfigMaps, secure route, network policy, NodePort, SCC, service account and CronJob, one broken app, operator install | Most. Each task names the resources and values; it's close to the DO280 labs |
| [Practice exam 2 — Applications and Networking](#exam2) | 3 h | 15 | App packaging and updates (Helm, Kustomize, image streams and triggers, rollout strategy and rollback), service serving certificates, network policies that keep routes working, memory HPA, Jobs, ClusterResourceQuota, user maintenance in an existing HTPasswd file, custom roles, operator with manual install-plan approval, service-account tokens | Less. Tasks describe the end state, not the commands |
| [Practice exam 3 — Troubleshooting and Operations](#exam3) | 2 h | 15 | A setup script breaks a project 9 ways (wrong service port, network policy, probe, quota, missing secret, bad storage class, node selector, CronJob, SCC grant); also cluster and node health checks, `oc adm inspect`, logs, a pod-reader cluster role, and changing a route to HTTPS | Least. Tasks describe symptoms; you find the cause. Less time than the real exam |

All three work on a fresh cluster and don't depend on each other. Exam 1 deletes `kubeadmin`, so take it last if you can't easily rebuild your cluster, or skip that step.

## Which one to take, and when

- **Start with Exam 1** once you've read the Concepts and Commands tabs. If you can't finish it in 3 hours, go back to the Commands tab for the tasks you missed before trying again.
- **Exam 2** checks whether you can work from requirements alone and covers the "application" half of the objectives in more depth.
- **Exam 3** is closest to how the real exam feels when something doesn't work: reading events, describe output and logs under time pressure. Aim to finish it in 2 hours so you have a buffer on the real one.
- On each exam page: start the timer, tick **Done** on finished tasks, and open a **Solution** only after trying. At the end, re-run every **Verify** block: later tasks can break earlier ones.
- Resetting: each exam has a clean-up block in its last section, and **Reset exam** clears its timer and Done boxes.

## A cluster to practice on

For setting up OpenShift Local (CRC) for these exams, and more free and paid options with estimated prices, see [Where to practice](#practice).

| Option | Cost | Notes |
|--------|------|-------|
| [Red Hat OpenShift Local](https://developers.redhat.com/products/openshift-local/overview) (formerly CodeReady Containers, CRC) | Free (Red Hat developer account) | Single-node cluster on your laptop with cluster-admin. Enough for nearly every task here; needs a lot of RAM. Node-maintenance tasks need a multi-node cluster |
| [Developer Sandbox for Red Hat OpenShift](https://developers.redhat.com/developer-sandbox) | Free | Shared cluster, **no cluster-admin**: fine for deploy, storage, probes and routes, but not for identity providers, SCCs, quotas or operators |
| DO280 labs in the [Red Hat Learning Subscription](https://www.redhat.com/en/services/training/learning-subscription) | Paid | The official course environment, the closest to the exam |
| A cloud or home-lab cluster | Varies | Multi-node, so you can also practise node labels, drains and RWX storage |

## Free practice exams on the Internet

| Resource | What it is | Notes |
|----------|------------|-------|
| [wejdross/ex-280-exam-prep](https://github.com/wejdross/ex-280-exam-prep) | GitHub: study notes, 27 hands-on topic walkthroughs and a self-grading 28-task mock exam | Runs on OpenShift Local |
| [rrama1/ocp](https://github.com/rrama1/ocp) | GitHub: one-month study plan and a 15-scenario hands-on mock exam with a solution walkthrough | Uses OpenShift Local |
| [awesome-redhat: EX280-OpenShift-Admin.md](https://github.com/winnerineast/awesome-redhat/blob/main/11-Certifications/EX280-OpenShift-Admin.md) | GitHub: short mock exam (identity providers, projects and RBAC, ingress) | Older; check the tasks against the current objectives |
| [aireddy73/EX280](https://github.com/aireddy73/EX280) | GitHub: practice questions and notes | Written for OpenShift 4.12; covers only some topics |
| [Open Exam Prep — EX280](https://open-exam-prep.com/practice/redhat-ex280) | Free practice questions with explanations | Question-and-answer style, not hands-on |
| [Web Asha — DO280/EX280 practice tasks](https://www.webasha.com/blog/openshift-do280-ex280-practice-questions-and-answers) | Blog post with practice questions and lab tasks | Unofficial; check its details against Red Hat's objectives |
| [Red Hat Learning Community: EX280 sample question format](https://learn.redhat.com/t5/General/EX280-Exam-Sample-Question-format/m-p/41953) | Forum thread | Red Hat staff confirm there's no official practice test and point to the DO280 labs and the objectives |

## Practice exams and courses for sale

Prices and contents change often; check the listing before buying. None of these are official Red Hat products.

| Resource | What it is | Notes |
|----------|------------|-------|
| [Red Hat Learning Subscription](https://www.redhat.com/en/services/training/learning-subscription) / DO280 | Official course with hands-on labs; some subscription tiers include exam attempts | The preparation Red Hat itself recommends ([exam page](https://www.redhat.com/en/services/training/red-hat-certified-openshift-administrator-exam)) |
| [Pluralsight — EX280 learning path](https://www.pluralsight.com/paths/red-hat-certified-specialist-in-openshift-administration-ex280) | Courses plus an "EX280 Practice Exam" hands-on lab (about 3¼ hours: install OpenShift Local, then exam-style tasks) | Subscription. Search Pluralsight for "EX280 Practice Exam" if the lab isn't linked from the path |
| [Udemy — EX280-Certified OpenShift Administrator Exam Prep Course](https://www.udemy.com/course/openshift-administration/) | Course with practice labs | Hands-on |
| [Udemy — OpenShift 4.16 EX280 Mastery: Hands-On Practice & Exam Prep](https://www.udemy.com/course/openshift-416-ex280-mastery-hands-on/) | Long video course with practice questions | Targets OpenShift 4.16 |
| [Udemy — Red Hat Certified OpenShift Administrator (EX280) 2026](https://www.udemy.com/course/red-hat-certified-openshift-administrator-ex280-2026/) | Practice exams with answer explanations | Question-based |
| [Udemy — Red Hat Certified OpenShift Administrator (EX280) Exam](https://www.udemy.com/course/red-hat-certified-openshift-administrator-ex280-exam/) | Concept-based practice exam | States that it doesn't simulate the real exam environment |
| [Udemy — EX280: Red Hat Certified System Administrator in OpenShift](https://www.udemy.com/course/ex280-red-hat-certified-system-administrator-in-openshift/) | Multiple-choice practice tests | The real exam has no multiple-choice questions; useful only for recall |

## Avoid "exam dumps"

Sites selling "real exam questions" or "dumps" for EX280 break the exam's non-disclosure agreement, and using them can cost you the certification. Since the exam is all hands-on, memorised answers don't help much anyway. Practise on a cluster instead.
