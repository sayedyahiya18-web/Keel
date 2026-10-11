import type {
  ConnectionType,
  NetworkGraph,
  NodePosition,
  Persona,
  PersonaConnection,
  SimulationConfig,
} from "@/types";
import { clamp } from "@/lib/utils";
import { deriveSeed, Rng } from "./prng";

function similarity(a: Persona, b: Persona): number {
  const shared = a.interests.filter((i) => b.interests.includes(i)).length;
  const interestSim = shared / Math.max(1, Math.max(a.interests.length, b.interests.length));
  const techSim = 1 - Math.abs(a.technicalLevel - b.technicalLevel);
  const targetSim = a.isTarget === b.isTarget ? 1 : 0.3;
  const localeSim = a.location === b.location ? 1 : 0.4;
  return clamp(interestSim * 0.45 + techSim * 0.25 + targetSim * 0.2 + localeSim * 0.1);
}

function assignClusters(personas: Persona[], rng: Rng): number[] {
  // Seed cluster centroids from the most influential personas, then assign each
  // persona to its most similar centroid. Deterministic given the rng.
  const clusterCount = clamp(
    Math.round(Math.sqrt(personas.length) / 1.6),
    2,
    10,
  );
  const sorted = [...personas].sort((a, b) => b.influenceScore - a.influenceScore);
  const centroids = sorted.slice(0, clusterCount);
  return personas.map((p) => {
    let best = 0;
    let bestScore = -1;
    centroids.forEach((c, idx) => {
      const s = similarity(p, c) + rng.next() * 0.05;
      if (s > bestScore) {
        bestScore = s;
        best = idx;
      }
    });
    return best;
  });
}

export interface GenerateNetworkResult {
  personas: Persona[];
  network: NetworkGraph;
}

/** NetworkGenerator — builds a directed homophilic social graph over the population. */
export class NetworkGenerator {
  generate(personas: Persona[], config: SimulationConfig): GenerateNetworkResult {
    return generateNetwork(personas, config);
  }
}

export function generateNetwork(
  input: Persona[],
  config: SimulationConfig,
): GenerateNetworkResult {
  const seed = deriveSeed(config.randomSeed, "network");
  const rng = new Rng(seed);
  const personas = input.map((p) => ({ ...p, networkConnections: [] as string[] }));
  const n = personas.length;
  const clusters = assignClusters(personas, rng);
  const clusterCount = Math.max(1, Math.max(...clusters) + 1);

  const connections: PersonaConnection[] = [];
  const adjacency = new Map<string, Set<string>>();
  personas.forEach((p) => adjacency.set(p.id, new Set()));

  const targetDegree = clamp(config.networkDensity, 0.02, 0.6) * Math.min(n - 1, 24);

  for (let i = 0; i < n; i++) {
    const a = personas[i]!;
    // Candidate partners: same cluster first, then a few cross-cluster jumps.
    const sameCluster: number[] = [];
    const otherCluster: number[] = [];
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      (clusters[j] === clusters[i] ? sameCluster : otherCluster).push(j);
    }
    const desired = Math.max(
      1,
      Math.round(targetDegree * (0.5 + a.socialActivity)),
    );

    const candidates = [
      ...rng.sample(sameCluster, Math.min(sameCluster.length, desired + 4)),
      ...rng.sample(otherCluster, Math.min(otherCluster.length, 3)),
    ];

    for (const j of candidates) {
      const b = personas[j]!;
      const edgeId = `e-${a.id}-${b.id}`;
      if (adjacency.get(a.id)!.has(b.id)) continue;
      const sim = similarity(a, b);
      const pull =
        sim * 0.7 +
        b.influenceScore * 0.4 +
        (clusters[i] === clusters[j] ? 0.15 : -0.05);
      if (!rng.bool(clamp(pull))) continue;

      const type: ConnectionType =
        b.influenceScore > 0.7 && b.influenceScore - a.influenceScore > 0.2
          ? "follows"
          : clusters[i] === clusters[j]
            ? "community"
            : "peer";

      const connection: PersonaConnection = {
        id: edgeId,
        sourceId: a.id,
        targetId: b.id,
        type,
        strength: clamp(sim * 0.6 + rng.next() * 0.4),
        activated: false,
        activatedRound: null,
        createdRound: null,
      };
      connections.push(connection);
      adjacency.get(a.id)!.add(b.id);
      a.networkConnections.push(b.id);

      // Homophilic ties are frequently reciprocated.
      if (rng.bool(clamp(0.25 + sim * 0.5)) && !adjacency.get(b.id)!.has(a.id)) {
        connections.push({
          id: `e-${b.id}-${a.id}`,
          sourceId: b.id,
          targetId: a.id,
          type,
          strength: connection.strength,
          activated: false,
          activatedRound: null,
          createdRound: null,
        });
        adjacency.get(b.id)!.add(a.id);
        b.networkConnections.push(a.id);
      }

      if (a.networkConnections.length >= desired) break;
    }
  }

  const nodes = layoutNodes(personas, clusters, clusterCount, config.randomSeed);

  return {
    personas,
    network: { nodes, connections, clusterCount },
  };
}

/**
 * Deterministic cluster-radial layout. Clusters are placed around a large ring;
 * members are packed in a smaller disc with seeded jitter. Cheap enough for
 * thousands of nodes and stable across replays.
 */
export function layoutNodes(
  personas: Persona[],
  clusters: number[],
  clusterCount: number,
  masterSeed: number,
): NodePosition[] {
  const rng = new Rng(deriveSeed(masterSeed, "layout"));
  const canvas = 1600;
  const center = canvas / 2;
  const ringRadius = canvas * 0.34;
  const counts = new Array(clusterCount).fill(0);
  personas.forEach((_, i) => (counts[clusters[i]!] += 1));

  const clusterCenters = Array.from({ length: clusterCount }, (_, c) => {
    const angle = (c / clusterCount) * Math.PI * 2 + rng.range(-0.15, 0.15);
    return {
      x: center + Math.cos(angle) * ringRadius,
      y: center + Math.sin(angle) * ringRadius,
      discR: Math.max(90, Math.sqrt(counts[c] ?? 1) * 46),
    };
  });

  return personas.map((p, i) => {
    const c = clusters[i]!;
    const cc = clusterCenters[c]!;
    const a = rng.next() * Math.PI * 2;
    const r = Math.sqrt(rng.next()) * cc.discR;
    return {
      id: p.id,
      x: cc.x + Math.cos(a) * r + (p.influenceScore > 0.75 ? rng.range(-8, 8) : 0),
      y: cc.y + Math.sin(a) * r,
      cluster: c,
    };
  });
}
