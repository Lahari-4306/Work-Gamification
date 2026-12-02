// DNA and genetics data

export interface DNABase {
  symbol: 'A' | 'T' | 'G' | 'C'
  name: string
  fullName: string
  color: number
  pairWith: 'A' | 'T' | 'G' | 'C'
  structure: 'purine' | 'pyrimidine'
}

export const DNA_BASES: DNABase[] = [
  {
    symbol: 'A',
    name: 'Adenine',
    fullName: 'Adenine (A)',
    color: 0x0ea5e9,
    pairWith: 'T',
    structure: 'purine',
  },
  {
    symbol: 'T',
    name: 'Thymine',
    fullName: 'Thymine (T)',
    color: 0xf97316,
    pairWith: 'A',
    structure: 'pyrimidine',
  },
  {
    symbol: 'G',
    name: 'Guanine',
    fullName: 'Guanine (G)',
    color: 0x22c55e,
    pairWith: 'C',
    structure: 'purine',
  },
  {
    symbol: 'C',
    name: 'Cytosine',
    fullName: 'Cytosine (C)',
    color: 0xeab308,
    pairWith: 'G',
    structure: 'pyrimidine',
  },
]

export const DNA_REPLICATION_STEPS = [
  {
    step: 1,
    title: 'Initiation',
    description: 'Helicase enzyme unwinds the DNA double helix at the origin of replication, creating a replication fork. Single-strand binding proteins stabilize the separated strands.',
    keyProteins: ['Helicase', 'Single-strand binding proteins', 'Topoisomerase'],
  },
  {
    step: 2,
    title: 'Primer Synthesis',
    description: 'Primase synthesizes short RNA primers on each template strand. DNA polymerase requires a free 3\' OH group to begin synthesis.',
    keyProteins: ['Primase', 'RNA primers'],
  },
  {
    step: 3,
    title: 'Leading Strand Synthesis',
    description: 'DNA polymerase III continuously synthesizes the leading strand in the 5\'→3\' direction, following the replication fork.',
    keyProteins: ['DNA Polymerase III', 'Sliding clamp'],
  },
  {
    step: 4,
    title: 'Lagging Strand Synthesis',
    description: 'DNA polymerase III synthesizes the lagging strand discontinuously as Okazaki fragments (1000–2000 bases in bacteria, 100–200 in eukaryotes).',
    keyProteins: ['DNA Polymerase III', 'Okazaki fragments'],
  },
  {
    step: 5,
    title: 'Primer Removal & Gap Filling',
    description: 'DNA polymerase I removes RNA primers and replaces them with DNA nucleotides. DNA ligase then seals the nicks between fragments.',
    keyProteins: ['DNA Polymerase I', 'DNA Ligase'],
  },
  {
    step: 6,
    title: 'Termination',
    description: 'Replication completes when forks meet or reach termination sequences. Topoisomerase resolves any remaining supercoils. Two identical DNA molecules result.',
    keyProteins: ['Topoisomerase', 'Tus protein (termination)'],
  },
]

export const GENETIC_CODE: Record<string, string> = {
  'UUU': 'Phe (F)', 'UUC': 'Phe (F)', 'UUA': 'Leu (L)', 'UUG': 'Leu (L)',
  'CUU': 'Leu (L)', 'CUC': 'Leu (L)', 'CUA': 'Leu (L)', 'CUG': 'Leu (L)',
  'AUU': 'Ile (I)', 'AUC': 'Ile (I)', 'AUA': 'Ile (I)', 'AUG': 'Met (M) START',
  'GUU': 'Val (V)', 'GUC': 'Val (V)', 'GUA': 'Val (V)', 'GUG': 'Val (V)',
  'UCU': 'Ser (S)', 'UCC': 'Ser (S)', 'UCA': 'Ser (S)', 'UCG': 'Ser (S)',
  'CCU': 'Pro (P)', 'CCC': 'Pro (P)', 'CCA': 'Pro (P)', 'CCG': 'Pro (P)',
  'ACU': 'Thr (T)', 'ACC': 'Thr (T)', 'ACA': 'Thr (T)', 'ACG': 'Thr (T)',
  'GCU': 'Ala (A)', 'GCC': 'Ala (A)', 'GCA': 'Ala (A)', 'GCG': 'Ala (A)',
  'UAU': 'Tyr (Y)', 'UAC': 'Tyr (Y)', 'UAA': 'STOP', 'UAG': 'STOP',
  'CAU': 'His (H)', 'CAC': 'His (H)', 'CAA': 'Gln (Q)', 'CAG': 'Gln (Q)',
  'AAU': 'Asn (N)', 'AAC': 'Asn (N)', 'AAA': 'Lys (K)', 'AAG': 'Lys (K)',
  'GAU': 'Asp (D)', 'GAC': 'Asp (D)', 'GAA': 'Glu (E)', 'GAG': 'Glu (E)',
  'UGU': 'Cys (C)', 'UGC': 'Cys (C)', 'UGA': 'STOP', 'UGG': 'Trp (W)',
  'CGU': 'Arg (R)', 'CGC': 'Arg (R)', 'CGA': 'Arg (R)', 'CGG': 'Arg (R)',
  'AGU': 'Ser (S)', 'AGC': 'Ser (S)', 'AGA': 'Arg (R)', 'AGG': 'Arg (R)',
  'GGU': 'Gly (G)', 'GGC': 'Gly (G)', 'GGA': 'Gly (G)', 'GGG': 'Gly (G)',
}

export const DNA_FACTS = [
  'The human genome contains approximately 3.2 billion base pairs',
  'If unwound, the DNA in a single human cell stretches ~2 meters',
  'DNA replicates at ~50 nucleotides per second in humans',
  'Error rate: ~1 mistake per 10^9 to 10^10 bases (proofreading)',
  'Telomeres protect chromosome ends; shorten with each division',
  'Only ~1–2% of human DNA codes for proteins (exons)',
  'The rest includes regulatory sequences, introns, and non-coding RNA genes',
  'Epigenetic modifications (methylation) affect gene expression without changing sequence',
  'CRISPR-Cas9 evolved as bacterial adaptive immunity against viruses',
  'Mitochondrial DNA is circular (like bacteria) and maternally inherited',
]

export const REPLICATION_FACTS = [
  'Replication is semi-conservative: each new molecule has one old and one new strand',
  'Prokaryotes have one origin; eukaryotes have thousands',
  'The replication fork moves bidirectionally from each origin',
  'Leading strand is continuous; lagging strand is discontinuous (Okazaki fragments)',
  'DNA polymerase can only add nucleotides to 3\' OH end (5\'→3\' synthesis)',
  'Proofreading: 3\'→5\' exonuclease activity removes mismatched bases',
  'Mismatch repair corrects errors missed by proofreading',
  'Telomerase adds repetitive sequences to chromosome ends in germ/stem cells',
  'Replication stress (stalled forks) can cause genome instability',
  'Cancer cells often have defective DNA repair mechanisms',
]