# Quotas d'eau régionaux

Application web en architecture microservices qui répartit l'eau des réservoirs entre les régions, sans dépasser le volume disponible.

## Identification du projet

- **Sujet :** 7 – Quotas d'eau régionaux
- **Filière :** Génie Logiciel (2GL), ITBS

## Contrat de personnalisation

| Élément | Choix |
|---------|-------|
| **Approche Config/Eureka** | Config Server d'abord : `spring.config.import=configserver:http://...` dans `application.properties`. Les services démarrent avec la configuration centralisée avant d'enregistrer dans Eureka. |
| **Format de configuration** | Fichiers `.properties` dans le dépôt Git `github.com/ghofranekhadhar/config.git`. Branche `main`, un fichier par service (ex: `distribution-service.properties`). |
| **Communication synchrone** | OpenFeign avec découverte Eureka : `@FeignClient(name="reservoir-service")`. Résilience via Resilience4j : `@CircuitBreaker` + `@Retry` avec fallback retournant `null`. Timeout : 2 secondes (connectTimeout + readTimeout). |
| **Communication asynchrone** | RabbitMQ avec MessageConverter Jackson. Exchange `reservoir.exchange` (Topic), routing key `reservoir.niveau.varie`, queue `distribution.niveau.queue`. DLX `reservoir.dlx` → DLQ `distribution.niveau.dlq`. |
| **Événement échangé** | `NiveauReservoirVarie` : champs `eventId` (UUID), `version` (Integer), `reservoirId` (Long), `ancienNiveau` (Double), `nouveauNiveau` (Double), `capacite` (Double), `dateEvenement` (LocalDateTime). |
| **Base de données** | MySQL 8.4, une base par service (`reservoirs` et `distribution`). Connector `mysql-connector-j`, JPA avec `ddl-auto=update`. |
| **Règles métier** | Seuil critique : 20% de la capacité (aucune allocation possible). Seuil de priorité : 50% de la capacité (seules les régions priorité 1 autorisées). |

## Architecture

```mermaid
flowchart LR
    UI[Angular] -->|1. HTTP| GW[API Gateway]
    UI -->|Auth| KC[Keycloak]
    GW -->|Vérifie JWT| KC
    GW -->|2. REST| RES[Service Réservoirs]
    GW -->|2. REST| DIS[Service Distribution]
    DIS -->|3. OpenFeign| RES
    RES -->|4. Événement| MQ[(RabbitMQ)]
    MQ -->|5. Consommation| DIS
    RES --> DB1[(Base reservoirs)]
    DIS --> DB2[(Base distribution)]

    CFG[Config Server] -.-> GIT[(Dépôt Git config)]
    EUR[Eureka]

    classDef front fill:#e3f2fd,stroke:#1565c0,color:#000
    classDef metier fill:#e8f5e9,stroke:#2e7d32,color:#000
    classDef socle fill:#fff3e0,stroke:#ef6c00,color:#000
    classDef data fill:#f3e5f5,stroke:#6a1b9a,color:#000
    class UI front
    class RES,DIS metier
    class GW,CFG,EUR,KC socle
    class DB1,DB2,MQ,GIT data
```

Tous les services lisent leur configuration depuis le Config Server. La Gateway et les services métier s'enregistrent dans Eureka. L'approche retenue est « Config Server d'abord ».

## Technologies

- **Backend :** Java 17, Spring Boot 4.1.2, Spring Cloud 2025.1.4
- **Communication :** OpenFeign, Resilience4j 2.4.0, RabbitMQ
- **Données :** MySQL 8.4 (une base par service)
- **Sécurité :** Keycloak 26.8.4, JWT
- **Monitoring :** Prometheus (v3.2.0), Grafana (11.5.0)
- **Frontend :** Angular 21
- **Conteneurisation :** Docker, Kubernetes
- **Cloud :** Google Kubernetes Engine (GKE), Caddy (reverse proxy HTTPS)

## Installation et exécution

### Prérequis

- Docker Desktop avec Kubernetes activé
- Un token GitHub en lecture sur le dépôt privé de configuration
- Variables d'environnement pour Keycloak et Grafana (voir `deploy/.env.example`)

### Exécution avec Docker

```powershell
$env:GIT_TOKEN = Read-Host "Token Git"
docker compose -f deploy/docker-compose.yml up -d --build
```

**Accès :**
- Application : http://localhost:4200
- Keycloak : http://localhost:8080
- RabbitMQ Management : http://localhost:15672
- Prometheus : http://localhost:9096
- Grafana : http://localhost:3000

### Exécution avec Kubernetes (local)

```powershell
# Créer le secret pour le token Git
$env:GIT_TOKEN = Read-Host "Token Git"
kubectl create secret generic git-token --from-literal=GIT_TOKEN=$env:GIT_TOKEN

# Créer le secret pour Keycloak (5 clés requises)
$env:KC_BOOTSTRAP_ADMIN_USERNAME = Read-Host "Nom utilisateur admin Keycloak"
$env:KC_BOOTSTRAP_ADMIN_PASSWORD = Read-Host "Mot de passe admin bootstrap Keycloak"
$env:KC_ADMIN_USER_PASSWORD = Read-Host "Mot de passe utilisateur admin@gmail.com"
$env:KC_LECTEUR_USER_PASSWORD = Read-Host "Mot de passe utilisateur ghofrane@gmail.com"
$env:KC_BACKEND_CLIENT_SECRET = Read-Host "Secret client backend Keycloak"
kubectl create secret generic keycloak-secrets `
  --from-literal=KC_BOOTSTRAP_ADMIN_USERNAME=$env:KC_BOOTSTRAP_ADMIN_USERNAME `
  --from-literal=KC_BOOTSTRAP_ADMIN_PASSWORD=$env:KC_BOOTSTRAP_ADMIN_PASSWORD `
  --from-literal=KC_ADMIN_USER_PASSWORD=$env:KC_ADMIN_USER_PASSWORD `
  --from-literal=KC_LECTEUR_USER_PASSWORD=$env:KC_LECTEUR_USER_PASSWORD `
  --from-literal=KC_BACKEND_CLIENT_SECRET=$env:KC_BACKEND_CLIENT_SECRET

# Déployer tous les services
kubectl apply -f deploy/k8s

# Vérifier les pods
kubectl get pods

# Accéder au frontend
kubectl port-forward service/frontend 4200:80
```

**Installation de metrics-server (nécessaire pour le HPA) :**

```powershell
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml

# Patch pour le développement local (accepte les certificats auto-signés)
'[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]' | Set-Content "$env:TEMP\patch.json" -Encoding ascii
kubectl patch deployment metrics-server -n kube-system --type=json --patch-file "$env:TEMP\patch.json"
```

### Déploiement sur Google Kubernetes Engine (GKE)

**Adresse publique :** https://34.52.141.231.sslip.io

Le nom de domaine `34.52.141.231.sslip.io` est un service gratuit qui résout automatiquement vers l'IP publique `34.52.141.231` (LoadBalancer de Caddy). Caddy génère automatiquement les certificats TLS via Let's Encrypt.

**Étapes de déploiement :**

```powershell
# 1. Créer le secret pour le token Git
$env:GIT_TOKEN = Read-Host "Token Git"
kubectl create secret generic git-token --from-literal=GIT_TOKEN=$env:GIT_TOKEN

# 2. Créer le secret pour Keycloak (5 clés requises)
$env:KC_BOOTSTRAP_ADMIN_USERNAME = Read-Host "Nom utilisateur admin Keycloak"
$env:KC_BOOTSTRAP_ADMIN_PASSWORD = Read-Host "Mot de passe admin bootstrap Keycloak"
$env:KC_ADMIN_USER_PASSWORD = Read-Host "Mot de passe utilisateur admin@gmail.com"
$env:KC_LECTEUR_USER_PASSWORD = Read-Host "Mot de passe utilisateur ghofrane@gmail.com"
$env:KC_BACKEND_CLIENT_SECRET = Read-Host "Secret client backend Keycloak"
kubectl create secret generic keycloak-secrets `
  --from-literal=KC_BOOTSTRAP_ADMIN_USERNAME=$env:KC_BOOTSTRAP_ADMIN_USERNAME `
  --from-literal=KC_BOOTSTRAP_ADMIN_PASSWORD=$env:KC_BOOTSTRAP_ADMIN_PASSWORD `
  --from-literal=KC_ADMIN_USER_PASSWORD=$env:KC_ADMIN_USER_PASSWORD `
  --from-literal=KC_LECTEUR_USER_PASSWORD=$env:KC_LECTEUR_USER_PASSWORD `
  --from-literal=KC_BACKEND_CLIENT_SECRET=$env:KC_BACKEND_CLIENT_SECRET

# 3. Déployer les services de base
kubectl apply -f deploy/k8s

# 4. Déployer les composants GKE (Caddy et Keycloak)
kubectl apply -f deploy/k8s-gke

# 5. Vérifier
kubectl get pods
kubectl get services
```

## Flux synchrone (OpenFeign avec Resilience4j)

Avant de créer ou de modifier un plan, le service Distribution interroge le service Réservoirs pour vérifier la disponibilité du volume.

**Appel :** `ReservoirClientService.getReservoir(reservoirId)` via OpenFeign, découverte Eureka

**Configuration Resilience4j :**
- **Timeout :** 2 secondes (connectTimeout et readTimeout)
- **Retry :** 3 tentatives avec 500 ms d'attente entre chaque
- **Circuit Breaker :** fenêtre de 5 appels, seuil 50%, ouvert pendant 10 secondes
- **Fallback :** retourne `null`, ce qui déclenche une réponse HTTP `503 Service Unavailable`

**Code :** Les annotations `@CircuitBreaker` et `@Retry` sont appliquées sur la méthode `getReservoir()` dans `ReservoirClientService`. Le fallback retourne `null`, et le service vérifie cette valeur pour renvoyer une erreur `503`.

## Flux asynchrone (RabbitMQ)

Quand le niveau d'un réservoir change (ajout d'une mesure), le service Réservoirs publie un événement. Le service Distribution le consomme pour créer ou lever une restriction.

### Configuration RabbitMQ

| Élément | Nom | Type |
|---|---|---|
| Exchange principal | `reservoir.exchange` | Topic |
| Routing key | `reservoir.niveau.varie` | - |
| Queue principale | `distribution.niveau.queue` | Durable |
| Dead-letter exchange | `reservoir.dlx` | Direct |
| Dead-letter queue | `distribution.niveau.dlq` | Durable |

La queue `distribution.niveau.queue` est configurée avec `x-dead-letter-exchange` pointant vers `reservoir.dlx`. Les messages rejetés sont transférés vers `distribution.niveau.dlq`.

### Schéma de l'événement

**Nom :** `NiveauReservoirVarie`

**Version :** 1

```json
{
  "eventId": "11111111-1111-1111-1111-111111111111",
  "version": 1,
  "reservoirId": 1,
  "ancienNiveau": 600.0,
  "nouveauNiveau": 150.0,
  "capacite": 1000.0,
  "dateEvenement": "2027-01-12T10:00:00"
}
```

### Idempotence

Le consommateur enregistre chaque `eventId` (UUID) dans la table `evenement_consomme` avec une contrainte d'unicité. Avant de traiter un événement, il vérifie s'il a déjà été consommé. Si oui, il l'ignore.

**Code :** `NiveauReservoirConsumer.consumeNiveauReservoirVarie()` vérifie `evenementConsommeRepository.findByEventId(event.getEventId())` et enregistre l'événement dans la table avant traitement.

### Gestion des versions

Le consommateur vérifie le champ `version`. Si la version est différente de 1, l'événement est rejeté et envoyé vers la DLQ.

### Retry et Dead Letter Queue (DLQ)

**Configuration retry (depuis Config Server) :**
- `spring.rabbitmq.listener.simple.retry.enabled=true`
- `spring.rabbitmq.listener.simple.retry.max-retries=3`

Quand la consommation d'un message échoue, Spring AMQP effectue 3 tentatives de relivraison. Après épuisement des 3 tentatives, le message est automatiquement transféré vers la Dead Letter Queue (`distribution.niveau.dlq`) via le mécanisme `x-dead-letter-exchange` configuré sur la queue principale.

**Code :** `RabbitMQConfig` configure `distributionQueue()` avec l'argument `x-dead-letter-exchange` pointant vers `reservoir.dlx`. Le binding lie ensuite la DLQ à cet exchange.

## Scénario de résilience

**Situation :** Le service Réservoirs devient indisponible. Le service Distribution doit refuser toute nouvelle allocation tout en conservant les plans existants.

**Étapes pour reproduire :**

1. Créer un réservoir, une région et un plan de distribution
2. Arrêter le service Réservoirs : `docker compose -f deploy/docker-compose.yml stop reservoir-service`
3. Tenter de créer un nouveau plan via le frontend ou l'API
4. Vérifier la réponse : HTTP `503 Service Unavailable` avec le message "Service Réservoirs indisponible : allocation refusée, les plans existants sont conservés."
5. Consulter la liste des plans : les plans créés à l'étape 1 sont toujours présents
6. Redémarrer le service : `docker compose -f deploy/docker-compose.yml start reservoir-service`

**Résultat attendu :** Le circuit breaker s'ouvre après plusieurs échecs, le fallback est appelé et renvoie `null`, ce qui déclenche une réponse `503`. Les plans existants restent intacts dans la base de données.

## Règles métier

### Gestion des quotas

La somme des volumes attribués sur un réservoir ne peut jamais dépasser le niveau actuel de ce réservoir. Cette vérification est effectuée de manière synchronisée pour éviter les conditions de concurrence.

**Code :** `PlanDistributionService.validateAndGetReservoir()` calcule la somme des volumes attribués et compare avec `reservoir.getNiveauActuel()`.

### Niveaux critiques et priorités

Deux seuils configurables contrôlent les allocations :

- **Seuil critique (20% par défaut) :** Si `niveauActuel ≤ 20% de la capacité`, aucune nouvelle allocation n'est possible. Le service renvoie HTTP `409` avec le message "Reservoir at critical level".

- **Seuil de priorité (40% par défaut) :** Si `niveauActuel < 40% de la capacité`, seules les régions de priorité 1 peuvent recevoir de l'eau. Les autres régions reçoivent HTTP `409` avec le message "Only priority 1 regions can allocate water below priority threshold".

**Code :** `PlanDistributionService.validateAndGetReservoir()` utilise les propriétés `quota.seuil-critique` et `quota.seuil-priorite` pour ces validations.

### Restriction automatique

Quand le niveau d'un réservoir atteint ou passe sous le seuil critique (20%), le consommateur RabbitMQ crée automatiquement une restriction active dans la base de données.

**Code :** `NiveauReservoirConsumer.consumeNiveauReservoirVarie()` vérifie `event.getNouveauNiveau() <= criticalLevel` et crée une `RestrictionReservoir` si c'est le cas.

## Mise à l'échelle (HPA)

Le service `reservoir-service` est configuré pour passer de 1 à 3 réplicas au-delà de 70% d'utilisation CPU.

**Configuration :** `deploy/k8s/hpa.yaml`
- **minReplicas :** 1
- **maxReplicas :** 3
- **targetCPUUtilizationPercentage :** 70

**Test réalisé sur GKE :**

```powershell
# Générer de la charge
kubectl run charge --image=busybox --restart=Never -- /bin/sh -c "while true; do wget -q -O- http://reservoir-service:9090/api/reservoirs >/dev/null; done"

# Observer la montée en charge
kubectl get hpa

# Arrêter la charge
kubectl delete pod charge
```

**Résultat :** CPU monté à 929%, le nombre de pods est passé de 1 à 3, puis redescendu à 1 après arrêt de la charge.

**Note :** Le service Distribution utilise un verrou local (`volumeLock`) pour protéger les quotas. Il reste donc en une seule copie pour éviter les conditions de concurrence.

## Sécurité (Keycloak)

L'authentification est assurée par Keycloak avec le realm `quotas-eau`.

**Rôles définis :**
- **ADMIN** : accès en écriture (GET, POST, PUT, PATCH, DELETE)
- **LECTEUR** : accès en lecture seule (GET uniquement)

**Vérification JWT :** La Gateway (`SecurityConfig`) vérifie le JWT de chaque requête et extrait les rôles depuis le claim `realm_access.roles`. Les rôles sont ajoutés avec le préfixe `ROLE_` pour Spring Security.

**Endpoints publics :** `/actuator/health` et les requêtes `OPTIONS` (pré-vérification CORS) sont accessibles sans authentification.

**Validation des erreurs :** Les erreurs de validation (HTTP `400`) affichent le message exact du backend dans le frontend. Par exemple, si un niveau dépasse la capacité, le message affiché est "niveauActuel must be between 0 and capacite" au lieu d'un message générique.

**Code :**
- Gateway : `SecurityConfig.securityWebFilterChain()` configure les autorisations par méthode HTTP
- Backend : `GlobalExceptionHandler` convertit les `IllegalArgumentException` en réponse `400` avec le message dans le JSON
- Frontend : `pages.ts`, fonction `erreur()` extrait `e?.error?.message` pour les erreurs `400`

## Monitoring (Prometheus et Grafana)

Prometheus collecte les métriques des services `reservoir-service` et `distribution-service` via l'endpoint `/actuator/prometheus`.

**Métriques collectées :**
- État UP/DOWN de chaque service (`up{application="service-name"}`)
- Requêtes HTTP par seconde (`rate(http_server_requests_seconds_count[1m])`)
- Erreurs HTTP 4xx et 5xx
- Mémoire JVM : heap utilisé (`jvm_memory_used_bytes{area="heap"}`) et maximum (`jvm_memory_max_bytes{area="heap"}`)
- Utilisation CPU (`process_cpu_usage`)

**Configuration :**
- Prometheus : `deploy/monitoring/prometheus.yml` (scrape config)
- Grafana datasource : `deploy/monitoring/provisioning/datasources/prometheus.yml`
- Dashboard : `deploy/monitoring/provisioning/dashboards/microservices-monitoring.json`

**Accès :**
- Prometheus : http://localhost:9096
- Grafana : http://localhost:3000 (admin / valeur de `GRAFANA_ADMIN_PASSWORD`)

## Captures d'écran

![Connexion Keycloak](docs/connexion.png)

![Tableau de bord de l'application](docs/tableau-de-bord.png)

![Gestion des restrictions d'eau](docs/restriction.png)

![Dashboard Grafana avec métriques](docs/grafana.png)

![Application déployée sur GKE](docs/gke.png)

![Test HPA - Montée en charge](docs/hpa-montee.png)

![Test HPA - Descente après arrêt de la charge](docs/hpa-descente.png)

---

