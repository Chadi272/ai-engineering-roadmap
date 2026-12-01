import { FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const FLASH = { label: 'Dao et al. 2022: FlashAttention (PDF in your folder)', local: '04_Generative_AI/pdfs/Dao_2022_FlashAttention.pdf' }
const CS336 = { label: 'Stanford CS336: Language Modeling from Scratch', url: 'https://cs336.stanford.edu/' }
const VLLM = { label: 'vLLM documentation: a popular LLM serving engine', url: 'https://docs.vllm.ai/' }

export default lesson({
  id: 'llm-efficiency',
  title: 'Making models fast: FlashAttention and friends',
  module: 'genai',
  topic: 'llm-fundamentals',
  minutes: 7,
  pieces: [
    piece(
      'Why speed is a memory problem',
      [
        P('GPUs have two kinds of memory: a small, very fast on-chip memory (SRAM) and a large, much slower main memory (HBM). Many LLM operations are **limited by how fast data moves** between them, not by how fast the chip can multiply. A faster algorithm is often one that **moves less data**.'),
        TABLE(
          ['Memory', 'Size', 'Speed'],
          ['On-chip SRAM', 'Megabytes', 'Very fast'],
          ['GPU main memory (HBM)', 'Tens of gigabytes', 'Slower, by an order of magnitude or more'],
        ),
      ],
      mc(
        'q1',
        'Many LLM operations are described as "memory-bound". What does that mean?',
        ['Their speed is limited by how fast data can be moved in and out of memory, not by how fast the chip can calculate', 'Reducing data movement can speed them up even if the arithmetic stays the same.'],
        [
          ['They need more memory than any GPU has', 'It describes the speed limit, not whether they fit.'],
          ['They cannot run on GPUs', 'They run well on GPUs. The speed depends on memory traffic.'],
          ['They forget what they computed', 'It is about speed, not forgetting.'],
        ],
      ),
      { goDeeper: [FLASH, CS336] },
    ),
    piece(
      'FlashAttention',
      [
        P('Standard attention builds the whole `n × n` score matrix, writes it to slow memory, reads it back for softmax, writes again, and reads again to multiply by the values. **FlashAttention** reorganises the calculation to work in small **tiles** that fit in fast on-chip memory, combining softmax and the multiplication on the fly, so the big matrix is **never written out**.'),
        FLOW(['Load a tile of Q, K, V into fast memory'], ['Compute scores, softmax and output for the tile'], ['Combine with earlier tiles'], ['Write only the final output']),
        NOTE('FlashAttention computes the exact same result as ordinary attention. It is faster and uses far less memory because it avoids slow memory traffic, not because it approximates.'),
      ],
      mc(
        'q2',
        'What makes FlashAttention faster than the standard implementation?',
        ['It processes attention in tiles inside fast on-chip memory and never stores the full n × n matrix, so there is much less memory traffic', 'The maths is identical. The data movement is not.'],
        [
          ['It ignores most of the tokens', 'It is exact, so all the tokens are used.'],
          ['It uses a smaller vocabulary', 'The vocabulary is unrelated to how attention is computed.'],
          ['It reduces the model to half its layers', 'The model is the same. Only the way attention is computed changes.'],
        ],
      ),
    ),
    piece(
      'The KV cache grows with length',
      [
        P('From the transformer lesson, the KV cache stores a key and a value for **every token, in every layer**. Its size is: 2 (key and value) × layers × KV heads × head size × tokens × bytes per number. For long conversations, or many users at once, it can rival the size of the model itself.'),
      ],
      predict(
        'q3',
        'A model has 32 layers, 8 KV heads of size 128, a 4,096-token context and 2 bytes per number. What does this print for the KV cache of one conversation, in gibibytes (1 GiB = 1024³ bytes)?',
        'layers, kv_heads, head_dim, tokens, nbytes = 32, 8, 128, 4096, 2\nsize = 2 * layers * kv_heads * head_dim * tokens * nbytes\nprint(size / 1024 ** 3)',
        ['0.5', 'The cache holds 536,870,912 bytes, which is exactly 0.5 GiB for one 4,096-token conversation. Ten simultaneous conversations would need 5 GiB.'],
        [
          ['0.25', 'That would be half as much. Count both the keys and the values (the leading factor 2).'],
          ['4.0', 'That is eight times too large.'],
          ['512', 'That is the size in mebibytes, not gibibytes.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Sharing keys and values: MQA and GQA',
      [
        P('To shrink the cache, many models let several query heads **share** one set of key and value heads. **Multi-query attention (MQA)** shares a single KV head among all query heads, and **grouped-query attention (GQA)** shares each KV head among a group. The model keeps most of its quality, but the cache (and the memory traffic when generating) shrinks by the sharing factor. That is why the example above had only 8 KV heads, even if the model has 32 query heads.'),
        TABLE(
          ['Variant', 'KV heads', 'Cache size'],
          ['Multi-head attention', 'Same as query heads (32)', 'Largest'],
          ['Grouped-query attention', 'A few (8)', 'Four times smaller than with 32'],
          ['Multi-query attention', '1', 'Smallest'],
        ),
      ],
      mc(
        'q4',
        'A model changes from 32 KV heads to 8 KV heads using grouped-query attention. What happens to the KV cache?',
        ['It becomes four times smaller, so more conversations fit on the same GPU', '8 is a quarter of 32, so the cache shrinks by four.'],
        [
          ['It becomes four times larger', 'Fewer KV heads means less to store.'],
          ['It stays the same', 'The cache holds one key and value per KV head, so it shrinks.'],
          ['It disappears', 'The cache is still needed, just smaller.'],
        ],
      ),
    ),
    piece(
      'Quantization and batching',
      [
        P('**Quantization** stores the weights (and sometimes the cache) with fewer bits: 8-bit or 4-bit instead of 16-bit. A 4-bit model needs about a quarter of the memory, runs faster on suitable hardware, and loses only a little quality when done well. **Continuous batching** is a serving trick: instead of waiting for a whole batch to finish, the server adds new requests to the batch as soon as another one ends, which keeps the GPU busy and raises throughput. Engines such as vLLM combine these ideas with a paged KV cache.'),
      ],
      predict(
        'q5',
        'A 70-billion-parameter model takes 2 bytes per parameter at 16-bit and 0.5 bytes at 4-bit. What does this print for the weights\' memory in GB at each precision?',
        'params = 70e9\nprint(params * 2 / 1e9, params * 0.5 / 1e9)',
        ['140.0 35.0', 'At 16-bit, the weights need 140 GB, which is more than one GPU holds. At 4-bit, they need about 35 GB, which fits on a single large GPU.'],
        [
          ['35.0 140.0', 'The order is swapped. Fewer bits need less memory.'],
          ['70.0 70.0', 'The precision changes the bytes per parameter, so the memory differs.'],
          ['140.0 70.0', 'At 0.5 bytes per parameter, the result is 35 GB.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Speculative decoding and mixture of experts',
      [
        P('Two more ideas you will meet. **Speculative decoding**: a small, fast "draft" model proposes several tokens, and the large model checks them all in **one pass**, keeping those it agrees with. Output quality is the same as running the large model alone, but several tokens can be accepted per pass.'),
        P('**Mixture of experts (MoE)**: each feed-forward layer holds many "expert" networks, and a small router sends each token to only a few of them. The model has a very large **total** number of parameters, but only a fraction is **active** per token, so it runs faster than a dense model with the same total size (though all the experts still need to be stored in memory).'),
      ],
      mc(
        'q6',
        'A mixture-of-experts model has 140 billion parameters in total, but uses only about 20 billion for each token. What is true about it?',
        ['Each token costs roughly the compute of a 20-billion-parameter model, but all 140 billion parameters still have to be held in memory', 'MoE saves compute per token, not storage.'],
        [
          ['It needs only 20 billion parameters\' worth of memory', 'All the experts must be available, so memory is for the full model.'],
          ['It is slower than a dense 140-billion model', 'Active compute is smaller, so it can be faster per token.'],
          ['It has no router', 'A router decides which experts handle each token.'],
        ],
      ),
    ),
  ],
  summary: [
    'LLM speed is often limited by memory movement, not arithmetic.',
    'FlashAttention computes exact attention in tiles in fast on-chip memory, never storing the full n × n matrix.',
    'The KV cache grows with length, layers and users. Grouped-query and multi-query attention shrink it by sharing key/value heads.',
    'Quantization, continuous batching, speculative decoding and mixture of experts all trade a bit of complexity for lower cost.',
  ],
  goDeeper: [FLASH, CS336, VLLM],
})
