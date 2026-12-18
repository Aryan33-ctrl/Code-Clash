import { buildProblem } from './helper.js';

const arrays = 'arrays-and-strings';
const searching = 'searching-and-sorting';
const lists = 'linked-lists';
let activeSection = 'arrays-and-hashing';

function problem(def) {
  const category = def.category || arrays;
  return buildProblem({
    title: def.title,
    slug: def.slug,
    category,
    difficulty: def.difficulty,
    topics: [activeSection],
    subtopics: def.subtopics,
    statement: def.statement,
    inputFormat: def.inputFormat,
    outputFormat: def.outputFormat,
    constraints: def.constraints,
    timeComplexity: def.timeComplexity,
    spaceComplexity: def.spaceComplexity,
    functionSignature: {
      name: def.name,
      params: def.params.map(([name, type]) => ({ name, type })),
      returnType: def.returnType,
    },
    sampleTests: def.sampleTests,
    hiddenTests: def.hiddenTests,
    referenceSolution: { language: 'javascript', code: def.code },
  });
}

export const REQUESTED_BATCH_ONE = [
  problem({
    title: 'Two Sum', slug: 'requested-two-sum', difficulty: 'easy',
    subtopics: ['hash-map', 'complement-search'],
    statement: 'Given an integer array and a target, find the two distinct positions whose values add to the target. Return their zero-based indices in either order. Every input has exactly one valid pair.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer target',
    outputFormat: 'JSON array containing the two zero-based indices',
    constraints: '2 <= nums.length <= 100000\n-10^9 <= nums[i], target <= 10^9\nExactly one pair exists.',
    timeComplexity: 'O(n)', spaceComplexity: 'O(n)',
    name: 'twoSum', params: [['nums', 'int[]'], ['target', 'int']], returnType: 'int[]',
    sampleTests: [
      { input: '[2,7,11,15]\n9', expectedOutput: '[0,1]', explanation: 'The values at indices 0 and 1 total 9.' },
      { input: '[3,2,4]\n6', expectedOutput: '[1,2]', explanation: 'The values 2 and 4 form the target.' },
    ],
    hiddenTests: [
      { input: '[3,3]\n6', expectedOutput: '[0,1]' },
      { input: '[-5,8,2,11]\n6', expectedOutput: '[0,3]' },
      { input: '[1,4,6,9]\n13', expectedOutput: '[1,3]' },
      { input: '[1000000000,-1000000000,7]\n0', expectedOutput: '[0,1]' },
    ],
    code: `var twoSum = function(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
};`,
  }),
  problem({
    title: 'Contains Duplicate', slug: 'requested-contains-duplicate', difficulty: 'easy',
    subtopics: ['hash-set'],
    statement: 'Determine whether an integer array contains any value more than once. Return true as soon as a repeated value is found, and false if all values are distinct.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'JSON boolean',
    constraints: '0 <= nums.length <= 100000\n-10^9 <= nums[i] <= 10^9',
    timeComplexity: 'O(n)', spaceComplexity: 'O(n)',
    name: 'containsDuplicate', params: [['nums', 'int[]']], returnType: 'bool',
    sampleTests: [
      { input: '[1,2,3,1]', expectedOutput: 'true', explanation: 'The value 1 appears twice.' },
      { input: '[1,2,3,4]', expectedOutput: 'false', explanation: 'Every value appears once.' },
    ],
    hiddenTests: [
      { input: '[]', expectedOutput: 'false' },
      { input: '[0,0]', expectedOutput: 'true' },
      { input: '[-2,5,8,-2]', expectedOutput: 'true' },
      { input: '[1000000000,-1000000000,7]', expectedOutput: 'false' },
    ],
    code: `var containsDuplicate = function(nums) {
  return new Set(nums).size !== nums.length;
};`,
  }),
  problem({
    title: 'Missing Number', slug: 'requested-missing-number', difficulty: 'easy',
    subtopics: ['array-math', 'xor'],
    statement: 'An array contains distinct integers chosen from 0 through n, with exactly one value absent. Return the absent value.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'Single integer',
    constraints: '1 <= nums.length <= 100000\n0 <= nums[i] <= nums.length\nAll values are distinct.',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'missingNumber', params: [['nums', 'int[]']], returnType: 'int',
    sampleTests: [
      { input: '[3,0,1]', expectedOutput: '2', explanation: 'The range 0 through 3 is missing 2.' },
      { input: '[0,1]', expectedOutput: '2', explanation: 'The largest candidate, 2, is absent.' },
    ],
    hiddenTests: [
      { input: '[9,6,4,2,3,5,7,0,1]', expectedOutput: '8' },
      { input: '[0]', expectedOutput: '1' },
      { input: '[1]', expectedOutput: '0' },
      { input: '[4,2,1,0]', expectedOutput: '3' },
    ],
    code: `var missingNumber = function(nums) {
  let answer = nums.length;
  for (let i = 0; i < nums.length; i++) answer ^= i ^ nums[i];
  return answer;
};`,
  }),
  problem({
    title: 'Majority Element', slug: 'requested-majority-element', difficulty: 'easy',
    subtopics: ['array-counting', 'boyer-moore'],
    statement: 'Return the value that occurs strictly more than half the time in the given nonempty integer array. The input guarantees such a value exists.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'Single integer: the majority value',
    constraints: '1 <= nums.length <= 100000\n-10^9 <= nums[i] <= 10^9\nA majority value is guaranteed.',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'majorityElement', params: [['nums', 'int[]']], returnType: 'int',
    sampleTests: [
      { input: '[3,2,3]', expectedOutput: '3', explanation: '3 occurs twice out of three positions.' },
      { input: '[2,2,1,1,1,2,2]', expectedOutput: '2', explanation: '2 is present in four of the seven positions.' },
    ],
    hiddenTests: [
      { input: '[5]', expectedOutput: '5' },
      { input: '[-1,-1,2,-1]', expectedOutput: '-1' },
      { input: '[7,7,7,2,3,7,7]', expectedOutput: '7' },
      { input: '[0,1,0,0,2,0,0]', expectedOutput: '0' },
    ],
    code: `var majorityElement = function(nums) {
  let candidate = 0, count = 0;
  for (const value of nums) {
    if (count === 0) candidate = value;
    count += value === candidate ? 1 : -1;
  }
  return candidate;
};`,
  }),
  problem({
    title: 'Single Number', slug: 'requested-single-number', difficulty: 'easy',
    subtopics: ['bit-manipulation', 'xor'],
    statement: 'In an integer array, every value occurs exactly twice except for one value that occurs once. Return the value that occurs once.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'Single integer',
    constraints: '1 <= nums.length <= 100001\n-2^31 <= nums[i] <= 2^31 - 1\nExactly one value occurs once; all others occur twice.',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'singleNumber', params: [['nums', 'int[]']], returnType: 'int',
    sampleTests: [
      { input: '[2,2,1]', expectedOutput: '1', explanation: 'Only 1 has no matching pair.' },
      { input: '[4,1,2,1,2]', expectedOutput: '4', explanation: 'The pairs cancel under XOR.' },
    ],
    hiddenTests: [
      { input: '[1]', expectedOutput: '1' },
      { input: '[-7,3,3]', expectedOutput: '-7' },
      { input: '[9,8,9,6,6]', expectedOutput: '8' },
      { input: '[0,-1,0]', expectedOutput: '-1' },
    ],
    code: `var singleNumber = function(nums) {
  let answer = 0;
  for (const value of nums) answer ^= value;
  return answer;
};`,
  }),
  problem({
    title: 'Best Time to Buy and Sell Stock', slug: 'requested-best-time-stock', difficulty: 'easy',
    subtopics: ['array-scan', 'greedy'],
    statement: 'Given a price for each consecutive day, choose one day to buy and a later day to sell. Return the greatest nonnegative profit possible; return 0 when no profitable trade exists.',
    inputFormat: 'Line 1: JSON array prices',
    outputFormat: 'Single integer: maximum profit',
    constraints: '1 <= prices.length <= 100000\n0 <= prices[i] <= 100000',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'maxProfit', params: [['prices', 'int[]']], returnType: 'int',
    sampleTests: [
      { input: '[7,1,5,3,6,4]', expectedOutput: '5', explanation: 'Buy at 1 and sell later at 6.' },
      { input: '[7,6,4,3,1]', expectedOutput: '0', explanation: 'Prices only fall, so no trade is profitable.' },
    ],
    hiddenTests: [
      { input: '[1,2]', expectedOutput: '1' },
      { input: '[2,4,1]', expectedOutput: '2' },
      { input: '[3,3,3]', expectedOutput: '0' },
      { input: '[5,1,8,2,10]', expectedOutput: '9' },
    ],
    code: `var maxProfit = function(prices) {
  let low = Infinity, best = 0;
  for (const price of prices) {
    low = Math.min(low, price);
    best = Math.max(best, price - low);
  }
  return best;
};`,
  }),
  problem({
    title: 'Product of Array Except Self', slug: 'requested-product-except-self', difficulty: 'medium',
    subtopics: ['prefix-products', 'array'],
    statement: 'For every position, return the product of all array values except the value at that position. Do not use division; the result is guaranteed to fit a signed 32-bit integer.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'JSON integer array of products',
    constraints: '2 <= nums.length <= 100000\n-30 <= nums[i] <= 30\nThe answer at every position fits in a signed 32-bit integer.',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1) extra space, excluding the output',
    name: 'productExceptSelf', params: [['nums', 'int[]']], returnType: 'int[]',
    sampleTests: [
      { input: '[1,2,3,4]', expectedOutput: '[24,12,8,6]', explanation: 'Each result multiplies the other three values.' },
      { input: '[-1,1,0,-3,3]', expectedOutput: '[0,0,9,0,0]', explanation: 'The zero makes all products except its own position zero.' },
    ],
    hiddenTests: [
      { input: '[2,3]', expectedOutput: '[3,2]' },
      { input: '[0,0,2]', expectedOutput: '[0,0,0]' },
      { input: '[1,0,4,5]', expectedOutput: '[0,20,0,0]' },
      { input: '[-2,3,-4]', expectedOutput: '[-12,8,-6]' },
    ],
    code: `var productExceptSelf = function(nums) {
  const out = Array(nums.length).fill(1);
  let prefix = 1;
  for (let i = 0; i < nums.length; i++) { out[i] = prefix; prefix *= nums[i]; }
  let suffix = 1;
  for (let i = nums.length - 1; i >= 0; i--) { out[i] *= suffix; suffix *= nums[i]; }
  return out;
};`,
  }),
  problem({
    title: 'Subarray Sum Equals K', slug: 'requested-subarray-sum-equals-k', difficulty: 'medium',
    subtopics: ['prefix-sum', 'hash-map'],
    statement: 'Count the nonempty contiguous subarrays whose values sum exactly to k. Values may be negative, so a moving positive-only window is not sufficient.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer k',
    outputFormat: 'Single integer: number of qualifying subarrays',
    constraints: '1 <= nums.length <= 20000\n-1000 <= nums[i] <= 1000\n-10^7 <= k <= 10^7',
    timeComplexity: 'O(n)', spaceComplexity: 'O(n)',
    name: 'subarraySum', params: [['nums', 'int[]'], ['k', 'int']], returnType: 'int',
    sampleTests: [
      { input: '[1,1,1]\n2', expectedOutput: '2', explanation: 'The first two and last two values each sum to 2.' },
      { input: '[1,2,3]\n3', expectedOutput: '2', explanation: 'The subarrays [1,2] and [3] qualify.' },
    ],
    hiddenTests: [
      { input: '[1,-1,0]\n0', expectedOutput: '3' },
      { input: '[3,4,7,2,-3,1,4,2]\n7', expectedOutput: '4' },
      { input: '[-1,-1,1]\n0', expectedOutput: '1' },
      { input: '[0,0,0]\n0', expectedOutput: '6' },
    ],
    code: `var subarraySum = function(nums, k) {
  const counts = new Map([[0, 1]]);
  let sum = 0, answer = 0;
  for (const value of nums) {
    sum += value;
    answer += counts.get(sum - k) || 0;
    counts.set(sum, (counts.get(sum) || 0) + 1);
  }
  return answer;
};`,
  }),
  problem({
    title: 'Longest Consecutive Sequence', slug: 'requested-longest-consecutive-sequence', difficulty: 'medium',
    subtopics: ['hash-set', 'sequence'],
    statement: 'Find the length of the longest run of consecutive integer values present in an unsorted array. The run need not occupy adjacent array positions.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'Single integer: longest run length',
    constraints: '0 <= nums.length <= 100000\n-10^9 <= nums[i] <= 10^9',
    timeComplexity: 'O(n) average', spaceComplexity: 'O(n)',
    name: 'longestConsecutive', params: [['nums', 'int[]']], returnType: 'int',
    sampleTests: [
      { input: '[100,4,200,1,3,2]', expectedOutput: '4', explanation: 'The sequence 1, 2, 3, 4 has length four.' },
      { input: '[0,3,7,2,5,8,4,6,0,1]', expectedOutput: '9', explanation: 'The values 0 through 8 form a run.' },
    ],
    hiddenTests: [
      { input: '[]', expectedOutput: '0' },
      { input: '[5]', expectedOutput: '1' },
      { input: '[1,2,0,1]', expectedOutput: '3' },
      { input: '[-3,-2,-1,8,9]', expectedOutput: '3' },
    ],
    code: `var longestConsecutive = function(nums) {
  const values = new Set(nums);
  let best = 0;
  for (const value of values) {
    if (!values.has(value - 1)) {
      let end = value;
      while (values.has(end + 1)) end++;
      best = Math.max(best, end - value + 1);
    }
  }
  return best;
};`,
  }),
  problem({
    title: 'Sort Colors', slug: 'requested-sort-colors', difficulty: 'medium',
    subtopics: ['three-way-partition', 'in-place-sorting'],
    statement: 'Rearrange an array containing only 0, 1, and 2 in nondecreasing order in place. Return the resulting array. Use a single pass and constant extra storage.',
    inputFormat: 'Line 1: JSON array nums containing only 0, 1, and 2',
    outputFormat: 'JSON sorted integer array',
    constraints: '1 <= nums.length <= 300\nnums[i] is 0, 1, or 2.',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'sortColors', params: [['nums', 'int[]']], returnType: 'int[]',
    sampleTests: [
      { input: '[2,0,2,1,1,0]', expectedOutput: '[0,0,1,1,2,2]', explanation: 'All 0s precede 1s, which precede 2s.' },
      { input: '[2,0,1]', expectedOutput: '[0,1,2]', explanation: 'The three values are placed in order.' },
    ],
    hiddenTests: [
      { input: '[0]', expectedOutput: '[0]' },
      { input: '[2,2,1,0,0]', expectedOutput: '[0,0,1,2,2]' },
      { input: '[1,1,1]', expectedOutput: '[1,1,1]' },
      { input: '[0,2,0,2,1,0]', expectedOutput: '[0,0,0,1,2,2]' },
    ],
    code: `var sortColors = function(nums) {
  let low = 0, mid = 0, high = nums.length - 1;
  while (mid <= high) {
    if (nums[mid] === 0) { [nums[low], nums[mid]] = [nums[mid], nums[low]]; low++; mid++; }
    else if (nums[mid] === 1) mid++;
    else { [nums[mid], nums[high]] = [nums[high], nums[mid]]; high--; }
  }
  return nums;
};`,
  }),
  problem({
    title: '3Sum', slug: 'requested-three-sum', difficulty: 'medium',
    subtopics: ['sorting', 'two-pointers'],
    statement: 'Return every distinct triple of values from the array whose sum is zero. A triple is distinct by its values, not by the indices that produced it. The result order does not matter.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'JSON array of unique triples, each in nondecreasing order',
    constraints: '3 <= nums.length <= 3000\n-10^5 <= nums[i] <= 10^5',
    timeComplexity: 'O(n^2)', spaceComplexity: 'O(n) for sorting and output',
    name: 'threeSum', params: [['nums', 'int[]']], returnType: 'int[][]',
    sampleTests: [
      { input: '[-1,0,1,2,-1,-4]', expectedOutput: '[[-1,-1,2],[-1,0,1]]', explanation: 'These are the two distinct zero-sum triples.' },
      { input: '[0,1,1]', expectedOutput: '[]', explanation: 'No three values sum to zero.' },
    ],
    hiddenTests: [
      { input: '[0,0,0,0]', expectedOutput: '[[0,0,0]]' },
      { input: '[-2,0,1,1,2]', expectedOutput: '[[-2,0,2],[-2,1,1]]' },
      { input: '[-4,-2,-1,0,1,2,4]', expectedOutput: '[[-4,0,4],[-2,0,2],[-1,0,1]]' },
      { input: '[-1,0,1,0]', expectedOutput: '[[-1,0,1]]' },
    ],
    code: `var threeSum = function(nums) {
  nums.sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < nums.length - 2; i++) {
    if (i && nums[i] === nums[i - 1]) continue;
    let l = i + 1, r = nums.length - 1;
    while (l < r) {
      const sum = nums[i] + nums[l] + nums[r];
      if (sum === 0) {
        out.push([nums[i], nums[l], nums[r]]);
        const a = nums[l], b = nums[r];
        while (l < r && nums[l] === a) l++;
        while (l < r && nums[r] === b) r--;
      } else if (sum < 0) l++;
      else r--;
    }
  }
  return out;
};`,
  }),
  problem({
    title: '4Sum', slug: 'requested-four-sum', difficulty: 'medium',
    subtopics: ['sorting', 'two-pointers'],
    statement: 'Return each distinct quadruple of values whose sum equals target. Each quadruple must be nondecreasing, and repeated values may be used only as often as they occur in the input. Result order is unrestricted.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer target',
    outputFormat: 'JSON array of distinct quadruples',
    constraints: '1 <= nums.length <= 200\n-10^9 <= nums[i], target <= 10^9',
    timeComplexity: 'O(n^3)', spaceComplexity: 'O(n) for sorting and output',
    name: 'fourSum', params: [['nums', 'int[]'], ['target', 'int']], returnType: 'int[][]',
    sampleTests: [
      { input: '[1,0,-1,0,-2,2]\n0', expectedOutput: '[[-2,-1,1,2],[-2,0,0,2],[-1,0,0,1]]', explanation: 'There are three unique value quadruples totaling zero.' },
      { input: '[2,2,2,2,2]\n8', expectedOutput: '[[2,2,2,2]]', explanation: 'Only one value combination is possible.' },
    ],
    hiddenTests: [
      { input: '[0,0,0,0]\n0', expectedOutput: '[[0,0,0,0]]' },
      { input: '[-3,-1,0,2,4,5]\n2', expectedOutput: '[[-3,-1,2,4]]' },
      { input: '[1,2,3,4]\n100', expectedOutput: '[]' },
      { input: '[-2,-1,-1,1,1,2,2]\n0', expectedOutput: '[[-2,-1,1,2],[-1,-1,1,1]]' },
    ],
    code: `var fourSum = function(nums, target) {
  nums.sort((a, b) => a - b);
  const out = [], n = nums.length;
  for (let i = 0; i < n - 3; i++) {
    if (i && nums[i] === nums[i - 1]) continue;
    for (let j = i + 1; j < n - 2; j++) {
      if (j > i + 1 && nums[j] === nums[j - 1]) continue;
      let l = j + 1, r = n - 1;
      while (l < r) {
        const sum = nums[i] + nums[j] + nums[l] + nums[r];
        if (sum === target) {
          out.push([nums[i], nums[j], nums[l], nums[r]]);
          const a = nums[l], b = nums[r];
          while (l < r && nums[l] === a) l++;
          while (l < r && nums[r] === b) r--;
        } else if (sum < target) l++;
        else r--;
      }
    }
  }
  return out;
};`,
  }),
  problem({
    title: 'Maximum Product Subarray', slug: 'requested-maximum-product-subarray', difficulty: 'medium',
    subtopics: ['dynamic-programming', 'array-scan'],
    statement: 'Return the largest product obtainable from any nonempty contiguous subarray. Products may change sign, so a negative running product can become the largest after another negative value.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'Single integer: maximum contiguous product',
    constraints: '1 <= nums.length <= 20000\n-10 <= nums[i] <= 10\nThe result fits a signed 32-bit integer.',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'maxProduct', params: [['nums', 'int[]']], returnType: 'int',
    sampleTests: [
      { input: '[2,3,-2,4]', expectedOutput: '6', explanation: 'The subarray [2,3] has product 6.' },
      { input: '[-2,0,-1]', expectedOutput: '0', explanation: 'The best single-element product is zero.' },
    ],
    hiddenTests: [
      { input: '[-2,3,-4]', expectedOutput: '24' },
      { input: '[0,2]', expectedOutput: '2' },
      { input: '[-2]', expectedOutput: '-2' },
      { input: '[-1,-3,-10,0,60]', expectedOutput: '60' },
    ],
    code: `var maxProduct = function(nums) {
  let high = nums[0], low = nums[0], best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i];
    if (x < 0) [high, low] = [low, high];
    high = Math.max(x, high * x);
    low = Math.min(x, low * x);
    best = Math.max(best, high);
  }
  return best;
};`,
  }),
  problem({
    title: 'First Missing Positive', slug: 'requested-first-missing-positive', difficulty: 'hard',
    subtopics: ['in-place-hashing', 'index-placement'],
    statement: 'Return the smallest positive integer absent from an unsorted integer array. Your algorithm must run in linear time and use constant auxiliary space.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'Single positive integer',
    constraints: '0 <= nums.length <= 100000\n-2^31 <= nums[i] <= 2^31 - 1',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'firstMissingPositive', params: [['nums', 'int[]']], returnType: 'int',
    sampleTests: [
      { input: '[1,2,0]', expectedOutput: '3', explanation: '1 and 2 exist, so 3 is first absent.' },
      { input: '[3,4,-1,1]', expectedOutput: '2', explanation: 'The positive value 2 does not appear.' },
    ],
    hiddenTests: [
      { input: '[7,8,9,11,12]', expectedOutput: '1' },
      { input: '[]', expectedOutput: '1' },
      { input: '[1,1]', expectedOutput: '2' },
      { input: '[2,3,4,5]', expectedOutput: '1' },
    ],
    code: `var firstMissingPositive = function(nums) {
  const n = nums.length;
  for (let i = 0; i < n; i++) {
    while (nums[i] >= 1 && nums[i] <= n && nums[nums[i] - 1] !== nums[i]) {
      const j = nums[i] - 1;
      [nums[i], nums[j]] = [nums[j], nums[i]];
    }
  }
  for (let i = 0; i < n; i++) if (nums[i] !== i + 1) return i + 1;
  return n + 1;
};`,
  }),
  problem({
    title: 'Count Smaller Numbers After Self', slug: 'requested-count-smaller-after-self', difficulty: 'hard',
    subtopics: ['merge-sort', 'inversion-count'],
    statement: 'For each array position, count how many values strictly smaller than its value occur to its right. Return the counts in the original order.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'JSON integer array of counts',
    constraints: '0 <= nums.length <= 100000\n-10^4 <= nums[i] <= 10^4',
    timeComplexity: 'O(n log n)', spaceComplexity: 'O(n)',
    name: 'countSmaller', params: [['nums', 'int[]']], returnType: 'int[]',
    sampleTests: [
      { input: '[5,2,6,1]', expectedOutput: '[2,1,1,0]', explanation: 'For 5, the later smaller values are 2 and 1.' },
      { input: '[-1]', expectedOutput: '[0]', explanation: 'There are no later positions.' },
    ],
    hiddenTests: [
      { input: '[]', expectedOutput: '[]' },
      { input: '[3,2,1]', expectedOutput: '[2,1,0]' },
      { input: '[2,0,1]', expectedOutput: '[2,0,0]' },
      { input: '[1,1,1]', expectedOutput: '[0,0,0]' },
    ],
    code: `var countSmaller = function(nums) {
  const n = nums.length, ids = Array.from({length: n}, (_, i) => i), counts = Array(n).fill(0);
  const temp = Array(n);
  function sort(lo, hi) {
    if (hi - lo <= 1) return;
    const mid = (lo + hi) >> 1;
    sort(lo, mid); sort(mid, hi);
    let i = lo, j = mid, k = lo, moved = 0;
    while (i < mid || j < hi) {
      if (j === hi || (i < mid && nums[ids[i]] <= nums[ids[j]])) {
        counts[ids[i]] += moved; temp[k++] = ids[i++];
      } else { moved++; temp[k++] = ids[j++]; }
    }
    for (let p = lo; p < hi; p++) ids[p] = temp[p];
  }
  sort(0, n);
  return counts;
};`,
  }),

  (activeSection = 'string-section', problem({
    title: 'Valid Anagram', slug: 'requested-valid-anagram', difficulty: 'easy',
    subtopics: ['frequency-counting', 'strings'],
    statement: 'Return whether two lowercase English strings contain exactly the same characters with the same multiplicities. Character order does not matter.',
    inputFormat: 'Line 1: string s\nLine 2: string t',
    outputFormat: 'JSON boolean',
    constraints: '0 <= s.length, t.length <= 100000\ns and t contain lowercase English letters.',
    timeComplexity: 'O(n + m)', spaceComplexity: 'O(1) for the fixed alphabet',
    name: 'isAnagram', params: [['s', 'string'], ['t', 'string']], returnType: 'bool',
    sampleTests: [
      { input: '"anagram"\n"nagaram"', expectedOutput: 'true', explanation: 'Both strings have the same character counts.' },
      { input: '"rat"\n"car"', expectedOutput: 'false', explanation: 'The strings contain different character counts.' },
    ],
    hiddenTests: [
      { input: '""\n""', expectedOutput: 'true' },
      { input: '"a"\n"aa"', expectedOutput: 'false' },
      { input: '"listen"\n"silent"', expectedOutput: 'true' },
      { input: '"aabb"\n"abab"', expectedOutput: 'true' },
    ],
    code: `var isAnagram = function(s, t) {
  if (s.length !== t.length) return false;
  const counts = new Array(26).fill(0);
  for (let i = 0; i < s.length; i++) { counts[s.charCodeAt(i) - 97]++; counts[t.charCodeAt(i) - 97]--; }
  return counts.every((count) => count === 0);
};`,
  })),
  problem({
    title: 'Valid Palindrome', slug: 'requested-valid-palindrome', difficulty: 'easy',
    subtopics: ['two-pointers', 'string-normalization'],
    statement: 'Ignore characters that are not English letters or digits, and compare the remaining characters without regard to case. Return whether the resulting sequence reads identically in both directions.',
    inputFormat: 'Line 1: JSON string s',
    outputFormat: 'JSON boolean',
    constraints: '1 <= s.length <= 200000\ns contains printable ASCII characters.',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'isPalindrome', params: [['s', 'string']], returnType: 'bool',
    sampleTests: [
      { input: '"A man, a plan, a canal: Panama"', expectedOutput: 'true', explanation: 'After filtering and lowercasing, both directions match.' },
      { input: '"race a car"', expectedOutput: 'false', explanation: 'The filtered text is not symmetric.' },
    ],
    hiddenTests: [
      { input: '" "', expectedOutput: 'true' },
      { input: '"0P"', expectedOutput: 'false' },
      { input: '".,!?"', expectedOutput: 'true' },
      { input: '"Was it a car or a cat I saw?"', expectedOutput: 'true' },
    ],
    code: `var isPalindrome = function(s) {
  let l = 0, r = s.length - 1;
  const valid = (c) => /[a-z0-9]/i.test(c);
  while (l < r) {
    while (l < r && !valid(s[l])) l++;
    while (l < r && !valid(s[r])) r--;
    if (s[l].toLowerCase() !== s[r].toLowerCase()) return false;
    l++; r--;
  }
  return true;
};`,
  }),
  problem({
    title: 'Longest Common Prefix', slug: 'requested-longest-common-prefix', difficulty: 'easy',
    subtopics: ['strings', 'prefix-scan'],
    statement: 'Return the longest string that appears at the beginning of every string in the input array. Return the empty string when there is no shared starting character.',
    inputFormat: 'Line 1: JSON array of strings strs',
    outputFormat: 'JSON string containing the common prefix',
    constraints: '1 <= strs.length <= 200\n0 <= strs[i].length <= 200\nstrs[i] contains lowercase English letters.',
    timeComplexity: 'O(total characters compared)', spaceComplexity: 'O(1) excluding output',
    name: 'longestCommonPrefix', params: [['strs', 'string[]']], returnType: 'string',
    sampleTests: [
      { input: '["flower","flow","flight"]', expectedOutput: 'fl', explanation: 'All three strings begin with "fl".' },
      { input: '["dog","racecar","car"]', expectedOutput: '', explanation: 'The strings share no first character.', allowEmptyOutput: true },
    ],
    hiddenTests: [
      { input: '["alone"]', expectedOutput: 'alone' },
      { input: '["","abc"]', expectedOutput: '', allowEmptyOutput: true },
      { input: '["interview","internet","internal"]', expectedOutput: 'inter' },
      { input: '["a","a","a"]', expectedOutput: 'a' },
    ],
    code: `var longestCommonPrefix = function(strs) {
  let prefix = strs[0];
  for (let i = 1; i < strs.length; i++) {
    while (!strs[i].startsWith(prefix)) prefix = prefix.slice(0, -1);
    if (!prefix) return '';
  }
  return prefix;
};`,
  }),
  problem({
    title: 'First Unique Character', slug: 'requested-first-unique-character', difficulty: 'easy',
    subtopics: ['frequency-counting', 'strings'],
    statement: 'Return the zero-based index of the first character that occurs exactly once in a lowercase English string. Return -1 if every character repeats.',
    inputFormat: 'Line 1: JSON string s',
    outputFormat: 'Single integer index, or -1',
    constraints: '1 <= s.length <= 100000\ns contains lowercase English letters.',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'firstUniqChar', params: [['s', 'string']], returnType: 'int',
    sampleTests: [
      { input: '"leetcode"', expectedOutput: '0', explanation: 'The initial l occurs once.' },
      { input: '"loveleetcode"', expectedOutput: '2', explanation: 'The first unique character is v at index 2.' },
    ],
    hiddenTests: [
      { input: '"aabb"', expectedOutput: '-1' },
      { input: '"z"', expectedOutput: '0' },
      { input: '"aabbcdd"', expectedOutput: '4' },
      { input: '"abcabcde"', expectedOutput: '6' },
    ],
    code: `var firstUniqChar = function(s) {
  const counts = new Array(26).fill(0);
  for (const c of s) counts[c.charCodeAt(0) - 97]++;
  for (let i = 0; i < s.length; i++) if (counts[s.charCodeAt(i) - 97] === 1) return i;
  return -1;
};`,
  }),
  problem({
    title: 'Group Anagrams', slug: 'requested-group-anagrams', difficulty: 'medium',
    subtopics: ['hash-map', 'sorting-keys'],
    statement: 'Partition the input words so that words made from the same letter counts are together. Return groups in any order; words inside each group may also be returned in any order.',
    inputFormat: 'Line 1: JSON array of lowercase strings strs',
    outputFormat: 'JSON array of string groups',
    constraints: '1 <= strs.length <= 10000\n0 <= strs[i].length <= 100\nstrs[i] contains lowercase English letters.',
    timeComplexity: 'O(n * m log m)', spaceComplexity: 'O(n * m)',
    name: 'groupAnagrams', params: [['strs', 'string[]']], returnType: 'string[][]',
    sampleTests: [
      { input: '["eat","tea","tan","ate","nat","bat"]', expectedOutput: '[["eat","tea","ate"],["tan","nat"],["bat"]]', explanation: 'Words with identical letter counts share a group.' },
      { input: '[""]', expectedOutput: '[[""]]', explanation: 'The empty word forms one group.' },
    ],
    hiddenTests: [
      { input: '["a"]', expectedOutput: '[["a"]]' },
      { input: '["ab","ba","abc","cab","bca","x"]', expectedOutput: '[["ab","ba"],["abc","cab","bca"],["x"]]' },
      { input: '["","b",""]', expectedOutput: '[["",""],["b"]]' },
      { input: '["listen","silent","enlist","google"]', expectedOutput: '[["listen","silent","enlist"],["google"]]' },
    ],
    code: `var groupAnagrams = function(strs) {
  const groups = new Map();
  for (const word of strs) {
    const key = word.split('').sort().join('');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(word);
  }
  return [...groups.values()];
};`,
  }),
  problem({
    title: 'Longest Substring Without Repeating Characters', slug: 'requested-longest-unique-substring', difficulty: 'medium',
    subtopics: ['sliding-window', 'hash-map'],
    statement: 'Find the length of the longest contiguous substring in which no character occurs more than once. The input may contain any visible ASCII character.',
    inputFormat: 'Line 1: JSON string s',
    outputFormat: 'Single integer: maximum length',
    constraints: '0 <= s.length <= 50000\ns contains visible ASCII characters.',
    timeComplexity: 'O(n)', spaceComplexity: 'O(min(n, character set))',
    name: 'lengthOfLongestSubstring', params: [['s', 'string']], returnType: 'int',
    sampleTests: [
      { input: '"abcabcbb"', expectedOutput: '3', explanation: 'The substring "abc" has three distinct characters.' },
      { input: '"bbbbb"', expectedOutput: '1', explanation: 'Any valid substring contains one b.' },
    ],
    hiddenTests: [
      { input: '""', expectedOutput: '0' },
      { input: '"pwwkew"', expectedOutput: '3' },
      { input: '" "', expectedOutput: '1' },
      { input: '"dvdf"', expectedOutput: '3' },
    ],
    code: `var lengthOfLongestSubstring = function(s) {
  const last = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    if (last.has(s[right])) left = Math.max(left, last.get(s[right]) + 1);
    last.set(s[right], right);
    best = Math.max(best, right - left + 1);
  }
  return best;
};`,
  }),
  problem({
    title: 'Longest Palindromic Substring', slug: 'requested-longest-palindromic-substring', difficulty: 'medium',
    subtopics: ['two-pointers', 'expand-around-center'],
    statement: 'Return any longest contiguous substring that reads the same forward and backward. If several have maximum length, any one is accepted.',
    inputFormat: 'Line 1: JSON string s',
    outputFormat: 'JSON string containing a longest palindrome',
    constraints: '1 <= s.length <= 1000\ns contains lowercase English letters.',
    timeComplexity: 'O(n^2)', spaceComplexity: 'O(1) excluding output',
    name: 'longestPalindrome', params: [['s', 'string']], returnType: 'string',
    sampleTests: [
      { input: '"babad"', expectedOutput: 'bab', explanation: '"aba" is also an accepted longest answer.' },
      { input: '"cbbd"', expectedOutput: 'bb', explanation: 'The central pair forms the longest palindrome.' },
    ],
    hiddenTests: [
      { input: '"a"', expectedOutput: 'a' },
      { input: '"ac"', expectedOutput: 'a' },
      { input: '"aaaa"', expectedOutput: 'aaaa' },
      { input: '"abacdfgdcaba"', expectedOutput: 'aba' },
    ],
    code: `var longestPalindrome = function(s) {
  let start = 0, end = 0;
  function expand(l, r) {
    while (l >= 0 && r < s.length && s[l] === s[r]) { l--; r++; }
    return [l + 1, r - 1];
  }
  for (let i = 0; i < s.length; i++) {
    for (const [l, r] of [expand(i, i), expand(i, i + 1)]) {
      if (r - l > end - start) { start = l; end = r; }
    }
  }
  return s.slice(start, end + 1);
};`,
  }),
  problem({
    title: 'String Compression', slug: 'requested-string-compression', difficulty: 'medium',
    subtopics: ['run-length-encoding', 'two-pointers'],
    statement: 'Compress consecutive equal characters by writing the character followed by its count when the count exceeds one. Return the compressed string; a run of one is written as only its character.',
    inputFormat: 'Line 1: JSON string s',
    outputFormat: 'JSON compressed string',
    constraints: '0 <= s.length <= 100000\ns contains lowercase English letters.',
    timeComplexity: 'O(n)', spaceComplexity: 'O(n) for the returned string',
    name: 'compressString', params: [['s', 'string']], returnType: 'string',
    sampleTests: [
      { input: '"aabcccccaaa"', expectedOutput: 'a2bc5a3', explanation: 'Consecutive runs are encoded with their multiplicities.' },
      { input: '"abcd"', expectedOutput: 'abcd', explanation: 'Every run has length one.' },
    ],
    hiddenTests: [
      { input: '""', expectedOutput: '', allowEmptyOutput: true },
      { input: '"zzzz"', expectedOutput: 'z4' },
      { input: '"aaabb"', expectedOutput: 'a3b2' },
      { input: '"a"', expectedOutput: 'a' },
    ],
    code: `var compressString = function(s) {
  const out = [];
  for (let i = 0; i < s.length;) {
    let j = i + 1;
    while (j < s.length && s[j] === s[i]) j++;
    out.push(s[i] + (j - i > 1 ? String(j - i) : ''));
    i = j;
  }
  return out.join('');
};`,
  }),
  problem({
    title: 'Minimum Window Substring', slug: 'requested-minimum-window-substring', difficulty: 'hard',
    subtopics: ['sliding-window', 'frequency-counting'],
    statement: 'Return the shortest substring of s containing every character in t with at least the multiplicity it has in t. Return an empty string if no such window exists. When equally short windows exist, return the leftmost.',
    inputFormat: 'Line 1: JSON string s\nLine 2: JSON string t',
    outputFormat: 'JSON string: the shortest qualifying window or empty string',
    constraints: '1 <= s.length, t.length <= 100000\ns and t contain English letters.',
    timeComplexity: 'O(n + m)', spaceComplexity: 'O(character set)',
    name: 'minWindow', params: [['s', 'string'], ['t', 'string']], returnType: 'string',
    sampleTests: [
      { input: '"ADOBECODEBANC"\n"ABC"', expectedOutput: 'BANC', explanation: '"BANC" is the shortest substring containing A, B, and C.' },
      { input: '"a"\n"a"', expectedOutput: 'a', explanation: 'The complete string is the only qualifying window.' },
    ],
    hiddenTests: [
      { input: '"a"\n"aa"', expectedOutput: '', allowEmptyOutput: true },
      { input: '"aaabdabcefaecbef"\n"abc"', expectedOutput: 'abc' },
      { input: '"ab"\n"b"', expectedOutput: 'b' },
      { input: '"bba"\n"ab"', expectedOutput: 'ba' },
    ],
    code: `var minWindow = function(s, t) {
  const need = new Map();
  for (const c of t) need.set(c, (need.get(c) || 0) + 1);
  let missing = t.length, left = 0, bestStart = 0, bestLength = Infinity;
  for (let right = 0; right < s.length; right++) {
    const c = s[right];
    if (need.has(c)) {
      if (need.get(c) > 0) missing--;
      need.set(c, need.get(c) - 1);
    }
    while (missing === 0) {
      if (right - left + 1 < bestLength) { bestStart = left; bestLength = right - left + 1; }
      const d = s[left++];
      if (need.has(d)) {
        need.set(d, need.get(d) + 1);
        if (need.get(d) > 0) missing++;
      }
    }
  }
  return bestLength === Infinity ? '' : s.slice(bestStart, bestStart + bestLength);
};`,
  }),
  problem({
    title: 'Regular Expression Matching', slug: 'requested-regular-expression-matching', difficulty: 'hard',
    subtopics: ['dynamic-programming', 'strings'],
    statement: 'Determine whether the entire text matches a pattern containing lowercase letters, dot, and star. A dot matches any one character; a star repeats the immediately preceding pattern element zero or more times. The star always has a preceding element.',
    inputFormat: 'Line 1: JSON string s\nLine 2: JSON pattern p',
    outputFormat: 'JSON boolean indicating a full-string match',
    constraints: '0 <= s.length <= 20\n1 <= p.length <= 30\ns contains lowercase letters; p contains lowercase letters, dot, and star and is valid.',
    timeComplexity: 'O(n * m)', spaceComplexity: 'O(n * m)',
    name: 'isMatch', params: [['s', 'string'], ['p', 'string']], returnType: 'bool',
    sampleTests: [
      { input: '"aa"\n"a"', expectedOutput: 'false', explanation: 'The pattern has room for only one character.' },
      { input: '"aa"\n"a*"', expectedOutput: 'true', explanation: 'The star repeats a to cover both characters.' },
    ],
    hiddenTests: [
      { input: '"ab"\n".*"', expectedOutput: 'true' },
      { input: '"aab"\n"c*a*b"', expectedOutput: 'true' },
      { input: '"mississippi"\n"mis*is*p*."', expectedOutput: 'false' },
      { input: '""\n"a*b*"', expectedOutput: 'true' },
    ],
    code: `var isMatch = function(s, p) {
  const dp = Array.from({length: s.length + 1}, () => Array(p.length + 1).fill(false));
  dp[0][0] = true;
  for (let j = 2; j <= p.length; j++) if (p[j - 1] === '*') dp[0][j] = dp[0][j - 2];
  for (let i = 1; i <= s.length; i++) {
    for (let j = 1; j <= p.length; j++) {
      if (p[j - 1] === '.' || p[j - 1] === s[i - 1]) dp[i][j] = dp[i - 1][j - 1];
      else if (p[j - 1] === '*') {
        dp[i][j] = dp[i][j - 2];
        if (p[j - 2] === '.' || p[j - 2] === s[i - 1]) dp[i][j] = dp[i][j] || dp[i - 1][j];
      }
    }
  }
  return dp[s.length][p.length];
};`,
  }),

  (activeSection = 'two-pointers-and-sliding-window', problem({
    title: 'Remove Duplicates from Sorted Array', slug: 'requested-remove-duplicates-sorted-array', difficulty: 'easy',
    subtopics: ['two-pointers', 'in-place-array'],
    statement: 'Given a nondecreasing integer array, remove repeated values in place so each distinct value occurs once at the beginning. Return the new length; the first returned-length entries must be the distinct values in sorted order.',
    inputFormat: 'Line 1: JSON sorted integer array nums',
    outputFormat: 'Single integer: the number of unique values',
    constraints: '0 <= nums.length <= 30000\n-100 <= nums[i] <= 100\nnums is sorted in nondecreasing order.',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'removeDuplicates', params: [['nums', 'int[]']], returnType: 'int',
    sampleTests: [
      { input: '[1,1,2]', expectedOutput: '2', explanation: 'The unique prefix is [1,2].' },
      { input: '[0,0,1,1,1,2,2,3,3,4]', expectedOutput: '5', explanation: 'There are five distinct values.' },
    ],
    hiddenTests: [
      { input: '[]', expectedOutput: '0' },
      { input: '[1]', expectedOutput: '1' },
      { input: '[2,2,2]', expectedOutput: '1' },
      { input: '[-3,-3,-1,0,0,4]', expectedOutput: '4' },
    ],
    code: `var removeDuplicates = function(nums) {
  if (nums.length === 0) return 0;
  let write = 1;
  for (let read = 1; read < nums.length; read++) {
    if (nums[read] !== nums[write - 1]) nums[write++] = nums[read];
  }
  return write;
};`,
  })),
  problem({
    title: 'Move Zeroes', slug: 'requested-move-zeroes', difficulty: 'easy',
    subtopics: ['two-pointers', 'in-place-array'],
    statement: 'Move every zero in the array to its end while preserving the relative order of all nonzero values. Modify the input array in place and return it.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'JSON array after stable zero movement',
    constraints: '1 <= nums.length <= 10000\n-2^31 <= nums[i] <= 2^31 - 1',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'moveZeroes', params: [['nums', 'int[]']], returnType: 'int[]',
    sampleTests: [
      { input: '[0,1,0,3,12]', expectedOutput: '[1,3,12,0,0]', explanation: 'Nonzero values remain in their original order.' },
      { input: '[0]', expectedOutput: '[0]', explanation: 'The only value is already at the end.' },
    ],
    hiddenTests: [
      { input: '[1,2,3]', expectedOutput: '[1,2,3]' },
      { input: '[0,0,1]', expectedOutput: '[1,0,0]' },
      { input: '[4,0,-1,0,2]', expectedOutput: '[4,-1,2,0,0]' },
      { input: '[0,0,0]', expectedOutput: '[0,0,0]' },
    ],
    code: `var moveZeroes = function(nums) {
  let write = 0;
  for (const value of nums) if (value !== 0) nums[write++] = value;
  while (write < nums.length) nums[write++] = 0;
  return nums;
};`,
  }),
  problem({
    title: 'Two Sum II', slug: 'requested-two-sum-ii', difficulty: 'medium',
    subtopics: ['two-pointers', 'sorted-array'],
    statement: 'Find the two distinct values in a nondecreasing array that add to target. Return their one-based indices in increasing order. Exactly one pair exists.',
    inputFormat: 'Line 1: JSON sorted integer array numbers\nLine 2: integer target',
    outputFormat: 'JSON array [leftIndex, rightIndex] using one-based indices',
    constraints: '2 <= numbers.length <= 30000\n-1000 <= numbers[i] <= 1000\nnumbers is sorted; exactly one solution exists.',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'twoSumII', params: [['numbers', 'int[]'], ['target', 'int']], returnType: 'int[]',
    sampleTests: [
      { input: '[2,7,11,15]\n9', expectedOutput: '[1,2]', explanation: 'The first two values sum to 9.' },
      { input: '[2,3,4]\n6', expectedOutput: '[1,3]', explanation: 'Values 2 and 4 form the pair.' },
    ],
    hiddenTests: [
      { input: '[-1,0]\n-1', expectedOutput: '[1,2]' },
      { input: '[1,2,3,4,5]\n8', expectedOutput: '[3,5]' },
      { input: '[-5,-2,0,3,9]\n7', expectedOutput: '[2,5]' },
      { input: '[0,0,3,4]\n0', expectedOutput: '[1,2]' },
    ],
    code: `var twoSumII = function(numbers, target) {
  let l = 0, r = numbers.length - 1;
  while (l < r) {
    const sum = numbers[l] + numbers[r];
    if (sum === target) return [l + 1, r + 1];
    if (sum < target) l++; else r--;
  }
  return [];
};`,
  }),
  problem({
    title: 'Container With Most Water', slug: 'requested-container-most-water', difficulty: 'medium',
    subtopics: ['two-pointers', 'greedy'],
    statement: 'Each array value is a vertical wall height at its index. Choose two walls and the x-axis to form a container; its area is the smaller height times the distance between walls. Return the greatest possible area.',
    inputFormat: 'Line 1: JSON array height',
    outputFormat: 'Single integer: maximum area',
    constraints: '2 <= height.length <= 100000\n0 <= height[i] <= 10000',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'maxArea', params: [['height', 'int[]']], returnType: 'int',
    sampleTests: [
      { input: '[1,8,6,2,5,4,8,3,7]', expectedOutput: '49', explanation: 'Walls of height 8 and 7 are eight positions apart.' },
      { input: '[1,1]', expectedOutput: '1', explanation: 'The only pair forms area 1.' },
    ],
    hiddenTests: [
      { input: '[4,3,2,1,4]', expectedOutput: '16' },
      { input: '[1,2,1]', expectedOutput: '2' },
      { input: '[2,3,10,5,7,8,9]', expectedOutput: '36' },
      { input: '[0,0,0]', expectedOutput: '0' },
    ],
    code: `var maxArea = function(height) {
  let l = 0, r = height.length - 1, best = 0;
  while (l < r) {
    best = Math.max(best, Math.min(height[l], height[r]) * (r - l));
    if (height[l] < height[r]) l++; else r--;
  }
  return best;
};`,
  }),
  problem({
    title: '3Sum Closest', slug: 'requested-three-sum-closest', difficulty: 'medium',
    subtopics: ['sorting', 'two-pointers'],
    statement: 'Choose three values whose sum is closest to target and return that sum. The input guarantees exactly one sum is closest.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer target',
    outputFormat: 'Single integer: the closest sum',
    constraints: '3 <= nums.length <= 1000\n-1000 <= nums[i], target <= 1000',
    timeComplexity: 'O(n^2)', spaceComplexity: 'O(1) extra beyond sorting',
    name: 'threeSumClosest', params: [['nums', 'int[]'], ['target', 'int']], returnType: 'int',
    sampleTests: [
      { input: '[-1,2,1,-4]\n1', expectedOutput: '2', explanation: 'The sum -1 + 2 + 1 is 2, one away from target.' },
      { input: '[0,0,0]\n1', expectedOutput: '0', explanation: 'The only available triple sums to 0.' },
    ],
    hiddenTests: [
      { input: '[1,1,1,0]\n-100', expectedOutput: '2' },
      { input: '[4,0,5,-5,3,3,0,-4,-5]\n-2', expectedOutput: '-2' },
      { input: '[-2,0,1,2]\n3', expectedOutput: '3' },
      { input: '[1,2,4,8,16]\n10', expectedOutput: '11' },
    ],
    code: `var threeSumClosest = function(nums, target) {
  nums.sort((a, b) => a - b);
  let best = nums[0] + nums[1] + nums[2];
  for (let i = 0; i < nums.length - 2; i++) {
    let l = i + 1, r = nums.length - 1;
    while (l < r) {
      const sum = nums[i] + nums[l] + nums[r];
      if (Math.abs(sum - target) < Math.abs(best - target)) best = sum;
      if (sum < target) l++; else if (sum > target) r--; else return sum;
    }
  }
  return best;
};`,
  }),
  problem({
    title: 'Longest Repeating Character Replacement', slug: 'requested-longest-character-replacement', difficulty: 'medium',
    subtopics: ['sliding-window', 'frequency-counting'],
    statement: 'A substring can be changed into one repeated uppercase letter using at most k character replacements. Return the maximum substring length achievable.',
    inputFormat: 'Line 1: JSON uppercase string s\nLine 2: nonnegative integer k',
    outputFormat: 'Single integer: maximum achievable length',
    constraints: '1 <= s.length <= 100000\ns contains uppercase English letters.\n0 <= k <= s.length',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1) for the fixed alphabet',
    name: 'characterReplacement', params: [['s', 'string'], ['k', 'int']], returnType: 'int',
    sampleTests: [
      { input: '"ABAB"\n2', expectedOutput: '4', explanation: 'Change two letters to make all characters equal.' },
      { input: '"AABABBA"\n1', expectedOutput: '4', explanation: 'One replacement yields a repeated block of length four.' },
    ],
    hiddenTests: [
      { input: '"AAAA"\n0', expectedOutput: '4' },
      { input: '"ABCDE"\n1', expectedOutput: '2' },
      { input: '"ABBB"\n2', expectedOutput: '4' },
      { input: '"BAAA"\n1', expectedOutput: '4' },
    ],
    code: `var characterReplacement = function(s, k) {
  const count = new Array(26).fill(0);
  let left = 0, maxCount = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    const idx = s.charCodeAt(right) - 65;
    count[idx]++;
    maxCount = Math.max(maxCount, count[idx]);
    while (right - left + 1 - maxCount > k) count[s.charCodeAt(left++) - 65]--;
    best = Math.max(best, right - left + 1);
  }
  return best;
};`,
  }),
  problem({
    title: 'Permutation in String', slug: 'requested-permutation-in-string', difficulty: 'medium',
    subtopics: ['sliding-window', 'frequency-counting'],
    statement: 'Return true if s2 contains a contiguous substring that is a rearrangement of s1. Both strings contain lowercase English letters.',
    inputFormat: 'Line 1: JSON string s1\nLine 2: JSON string s2',
    outputFormat: 'JSON boolean',
    constraints: '1 <= s1.length, s2.length <= 10000\ns1 and s2 contain lowercase English letters.',
    timeComplexity: 'O(n + m)', spaceComplexity: 'O(1)',
    name: 'checkInclusion', params: [['s1', 'string'], ['s2', 'string']], returnType: 'bool',
    sampleTests: [
      { input: '"ab"\n"eidbaooo"', expectedOutput: 'true', explanation: '"ba" is a permutation of "ab".' },
      { input: '"ab"\n"eidboaoo"', expectedOutput: 'false', explanation: 'No two-character window contains one a and one b.' },
    ],
    hiddenTests: [
      { input: '"a"\n"a"', expectedOutput: 'true' },
      { input: '"abc"\n"bbbca"', expectedOutput: 'true' },
      { input: '"adc"\n"dcda"', expectedOutput: 'true' },
      { input: '"hello"\n"ooolleoooleh"', expectedOutput: 'false' },
    ],
    code: `var checkInclusion = function(s1, s2) {
  if (s1.length > s2.length) return false;
  const diff = new Array(26).fill(0);
  for (let i = 0; i < s1.length; i++) { diff[s1.charCodeAt(i) - 97]++; diff[s2.charCodeAt(i) - 97]--; }
  let nonzero = diff.reduce((n, x) => n + (x !== 0), 0);
  if (nonzero === 0) return true;
  for (let right = s1.length; right < s2.length; right++) {
    for (const delta of [[s2.charCodeAt(right) - 97, -1], [s2.charCodeAt(right - s1.length) - 97, 1]]) {
      const [i, d] = delta;
      if (diff[i] !== 0) nonzero--;
      diff[i] += d;
      if (diff[i] !== 0) nonzero++;
    }
    if (nonzero === 0) return true;
  }
  return false;
};`,
  }),
  problem({
    title: 'Maximum Average Subarray', slug: 'requested-maximum-average-subarray', difficulty: 'medium',
    subtopics: ['sliding-window', 'prefix-sum'],
    statement: 'Among all contiguous windows of exactly k elements, return the largest arithmetic average. Return a floating-point number.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer k',
    outputFormat: 'JSON number: maximum average',
    constraints: '1 <= k <= nums.length <= 100000\n-10000 <= nums[i] <= 10000',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'findMaxAverage', params: [['nums', 'int[]'], ['k', 'int']], returnType: 'double',
    sampleTests: [
      { input: '[1,12,-5,-6,50,3]\n4', expectedOutput: '12.75', explanation: 'The window [12,-5,-6,50] averages 12.75.' },
      { input: '[5]\n1', expectedOutput: '5', explanation: 'The only length-one window averages 5.' },
    ],
    hiddenTests: [
      { input: '[0,4,0,3,2]\n1', expectedOutput: '4' },
      { input: '[-1,-2,-3,-4]\n2', expectedOutput: '-1.5' },
      { input: '[1,2,3,4,5]\n3', expectedOutput: '4' },
      { input: '[10000,-10000,10000]\n2', expectedOutput: '0' },
    ],
    code: `var findMaxAverage = function(nums, k) {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += nums[i];
  let best = sum;
  for (let i = k; i < nums.length; i++) {
    sum += nums[i] - nums[i - k];
    best = Math.max(best, sum);
  }
  return best / k;
};`,
  }),
  problem({
    title: 'Sliding Window Maximum', slug: 'requested-sliding-window-maximum', difficulty: 'hard',
    subtopics: ['monotonic-deque', 'sliding-window'],
    statement: 'For each contiguous window of size k, report its maximum value in left-to-right window order.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer k',
    outputFormat: 'JSON integer array containing one maximum per window',
    constraints: '1 <= nums.length <= 100000\n1 <= k <= nums.length\n-10^4 <= nums[i] <= 10^4',
    timeComplexity: 'O(n)', spaceComplexity: 'O(k)',
    name: 'maxSlidingWindow', params: [['nums', 'int[]'], ['k', 'int']], returnType: 'int[]',
    sampleTests: [
      { input: '[1,3,-1,-3,5,3,6,7]\n3', expectedOutput: '[3,3,5,5,6,7]', explanation: 'Each output is the greatest value in its three-element window.' },
      { input: '[1]\n1', expectedOutput: '[1]', explanation: 'The sole window contains one value.' },
    ],
    hiddenTests: [
      { input: '[9,8,7,6]\n2', expectedOutput: '[9,8,7]' },
      { input: '[4,4,4,4]\n3', expectedOutput: '[4,4]' },
      { input: '[-7,-8,-6,-5]\n2', expectedOutput: '[-7,-6,-5]' },
      { input: '[1,3,1,2,0,5]\n4', expectedOutput: '[3,3,5]' },
    ],
    code: `var maxSlidingWindow = function(nums, k) {
  const deque = [], out = [];
  for (let i = 0; i < nums.length; i++) {
    while (deque.length && deque[0] <= i - k) deque.shift();
    while (deque.length && nums[deque[deque.length - 1]] <= nums[i]) deque.pop();
    deque.push(i);
    if (i >= k - 1) out.push(nums[deque[0]]);
  }
  return out;
};`,
  }),
  problem({
    title: 'Minimum Number of K Consecutive Bit Flips', slug: 'requested-minimum-k-bit-flips', difficulty: 'hard',
    subtopics: ['greedy', 'sliding-window'],
    statement: 'A flip selects exactly k consecutive bits and toggles each selected bit. Return the minimum number of flips needed to make every bit one, or -1 if it cannot be done.',
    inputFormat: 'Line 1: JSON binary integer array nums\nLine 2: integer k',
    outputFormat: 'Single integer: minimum flips, or -1',
    constraints: '1 <= nums.length <= 100000\nnums[i] is 0 or 1\n1 <= k <= nums.length',
    timeComplexity: 'O(n)', spaceComplexity: 'O(n)',
    name: 'minKBitFlips', params: [['nums', 'int[]'], ['k', 'int']], returnType: 'int',
    sampleTests: [
      { input: '[0,1,0]\n1', expectedOutput: '2', explanation: 'Flip the first and last bit individually.' },
      { input: '[1,1,0]\n2', expectedOutput: '-1', explanation: 'No length-two flip can make all bits one.' },
    ],
    hiddenTests: [
      { input: '[0,0,0,1,0,1,1,0]\n3', expectedOutput: '3' },
      { input: '[1,1,1]\n3', expectedOutput: '0' },
      { input: '[0,0]\n2', expectedOutput: '1' },
      { input: '[0,1,1,1,0]\n2', expectedOutput: '4' },
    ],
    code: `var minKBitFlips = function(nums, k) {
  const starts = Array(nums.length).fill(0);
  let active = 0, flips = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i >= k) active ^= starts[i - k];
    if ((nums[i] ^ active) === 0) {
      if (i + k > nums.length) return -1;
      starts[i] = 1; active ^= 1; flips++;
    }
  }
  return flips;
};`,
  }),

  (activeSection = 'binary-search-and-sorting', problem({
    title: 'Binary Search', slug: 'requested-binary-search', category: searching, difficulty: 'easy',
    subtopics: ['binary-search', 'sorted-array'],
    statement: 'Given a sorted array of distinct integers, return the index of target. Return -1 if target is absent.',
    inputFormat: 'Line 1: JSON sorted integer array nums\nLine 2: integer target',
    outputFormat: 'Single integer index, or -1',
    constraints: '0 <= nums.length <= 100000\n-10^9 <= nums[i], target <= 10^9\nnums is strictly increasing.',
    timeComplexity: 'O(log n)', spaceComplexity: 'O(1)',
    name: 'binarySearch', params: [['nums', 'int[]'], ['target', 'int']], returnType: 'int',
    sampleTests: [
      { input: '[-1,0,3,5,9,12]\n9', expectedOutput: '4', explanation: 'Target 9 is at index 4.' },
      { input: '[-1,0,3,5,9,12]\n2', expectedOutput: '-1', explanation: '2 does not occur in the array.' },
    ],
    hiddenTests: [
      { input: '[]\n4', expectedOutput: '-1' },
      { input: '[5]\n5', expectedOutput: '0' },
      { input: '[-8,-3,0,7]\n-8', expectedOutput: '0' },
      { input: '[1,4,6,10,15]\n15', expectedOutput: '4' },
    ],
    code: `var binarySearch = function(nums, target) {
  let l = 0, r = nums.length - 1;
  while (l <= r) {
    const m = l + Math.floor((r - l) / 2);
    if (nums[m] === target) return m;
    if (nums[m] < target) l = m + 1; else r = m - 1;
  }
  return -1;
};`,
  })),
  problem({
    title: 'Search Insert Position', slug: 'requested-search-insert-position', category: searching, difficulty: 'easy',
    subtopics: ['binary-search', 'lower-bound'],
    statement: 'Return the index where target appears in a sorted array of distinct integers. If it is absent, return the index where it should be inserted to preserve order.',
    inputFormat: 'Line 1: JSON sorted integer array nums\nLine 2: integer target',
    outputFormat: 'Single integer insertion index',
    constraints: '0 <= nums.length <= 10000\n-10000 <= nums[i], target <= 10000\nnums is strictly increasing.',
    timeComplexity: 'O(log n)', spaceComplexity: 'O(1)',
    name: 'searchInsert', params: [['nums', 'int[]'], ['target', 'int']], returnType: 'int',
    sampleTests: [
      { input: '[1,3,5,6]\n5', expectedOutput: '2', explanation: '5 already occupies index 2.' },
      { input: '[1,3,5,6]\n2', expectedOutput: '1', explanation: '2 belongs between 1 and 3.' },
    ],
    hiddenTests: [
      { input: '[1,3,5,6]\n7', expectedOutput: '4' },
      { input: '[1,3,5,6]\n0', expectedOutput: '0' },
      { input: '[]\n9', expectedOutput: '0' },
      { input: '[2]\n1', expectedOutput: '0' },
    ],
    code: `var searchInsert = function(nums, target) {
  let l = 0, r = nums.length;
  while (l < r) {
    const m = l + Math.floor((r - l) / 2);
    if (nums[m] < target) l = m + 1; else r = m;
  }
  return l;
};`,
  }),
  problem({
    title: 'First and Last Position', slug: 'requested-first-last-position', category: searching, difficulty: 'medium',
    subtopics: ['binary-search', 'lower-bound'],
    statement: 'In a nondecreasing integer array, find the first and last indices of target. Return [-1,-1] if it does not occur.',
    inputFormat: 'Line 1: JSON sorted integer array nums\nLine 2: integer target',
    outputFormat: 'JSON array [firstIndex,lastIndex]',
    constraints: '0 <= nums.length <= 100000\n-10^9 <= nums[i], target <= 10^9\nnums is nondecreasing.',
    timeComplexity: 'O(log n)', spaceComplexity: 'O(1)',
    name: 'searchRange', params: [['nums', 'int[]'], ['target', 'int']], returnType: 'int[]',
    sampleTests: [
      { input: '[5,7,7,8,8,10]\n8', expectedOutput: '[3,4]', explanation: 'The two occurrences span indices 3 through 4.' },
      { input: '[5,7,7,8,8,10]\n6', expectedOutput: '[-1,-1]', explanation: 'The target is not in the array.' },
    ],
    hiddenTests: [
      { input: '[]\n0', expectedOutput: '[-1,-1]' },
      { input: '[2,2,2]\n2', expectedOutput: '[0,2]' },
      { input: '[1,2,3]\n1', expectedOutput: '[0,0]' },
      { input: '[1,2,3]\n3', expectedOutput: '[2,2]' },
    ],
    code: `var searchRange = function(nums, target) {
  function lower(value) {
    let l = 0, r = nums.length;
    while (l < r) { const m = (l + r) >> 1; if (nums[m] < value) l = m + 1; else r = m; }
    return l;
  }
  const first = lower(target);
  if (first === nums.length || nums[first] !== target) return [-1, -1];
  return [first, lower(target + 1) - 1];
};`,
  }),
  problem({
    title: 'Search in Rotated Sorted Array', slug: 'requested-search-rotated-array', category: searching, difficulty: 'medium',
    subtopics: ['binary-search', 'rotated-array'],
    statement: 'A strictly increasing array has been rotated at an unknown pivot. Return target’s index in the rotated array, or -1 if it is absent.',
    inputFormat: 'Line 1: JSON rotated integer array nums\nLine 2: integer target',
    outputFormat: 'Single integer index, or -1',
    constraints: '1 <= nums.length <= 5000\n-10^4 <= nums[i], target <= 10^4\nAll values are distinct.',
    timeComplexity: 'O(log n)', spaceComplexity: 'O(1)',
    name: 'searchRotated', params: [['nums', 'int[]'], ['target', 'int']], returnType: 'int',
    sampleTests: [
      { input: '[4,5,6,7,0,1,2]\n0', expectedOutput: '4', explanation: '0 is at index 4 after rotation.' },
      { input: '[4,5,6,7,0,1,2]\n3', expectedOutput: '-1', explanation: '3 does not appear.' },
    ],
    hiddenTests: [
      { input: '[1]\n0', expectedOutput: '-1' },
      { input: '[3,1]\n1', expectedOutput: '1' },
      { input: '[6,7,8,1,2,3,4,5]\n8', expectedOutput: '2' },
      { input: '[5,1,3]\n5', expectedOutput: '0' },
    ],
    code: `var searchRotated = function(nums, target) {
  let l = 0, r = nums.length - 1;
  while (l <= r) {
    const m = (l + r) >> 1;
    if (nums[m] === target) return m;
    if (nums[l] <= nums[m]) {
      if (nums[l] <= target && target < nums[m]) r = m - 1; else l = m + 1;
    } else {
      if (nums[m] < target && target <= nums[r]) l = m + 1; else r = m - 1;
    }
  }
  return -1;
};`,
  }),
  problem({
    title: 'Find Minimum in Rotated Sorted Array', slug: 'requested-find-minimum-rotated-array', category: searching, difficulty: 'medium',
    subtopics: ['binary-search', 'rotated-array'],
    statement: 'A strictly increasing array was rotated between zero and n-1 positions. Return its minimum value.',
    inputFormat: 'Line 1: JSON rotated integer array nums',
    outputFormat: 'Single integer: minimum value',
    constraints: '1 <= nums.length <= 5000\n-5000 <= nums[i] <= 5000\nAll values are distinct.',
    timeComplexity: 'O(log n)', spaceComplexity: 'O(1)',
    name: 'findMin', params: [['nums', 'int[]']], returnType: 'int',
    sampleTests: [
      { input: '[3,4,5,1,2]', expectedOutput: '1', explanation: 'The rotation places the smallest value at index 3.' },
      { input: '[4,5,6,7,0,1,2]', expectedOutput: '0', explanation: '0 is the smallest array value.' },
    ],
    hiddenTests: [
      { input: '[11,13,15,17]', expectedOutput: '11' },
      { input: '[2,1]', expectedOutput: '1' },
      { input: '[5]', expectedOutput: '5' },
      { input: '[6,7,1,2,3,4,5]', expectedOutput: '1' },
    ],
    code: `var findMin = function(nums) {
  let l = 0, r = nums.length - 1;
  while (l < r) {
    const m = (l + r) >> 1;
    if (nums[m] > nums[r]) l = m + 1; else r = m;
  }
  return nums[l];
};`,
  }),
  problem({
    title: 'Koko Eating Bananas', slug: 'requested-koko-eating-bananas', category: searching, difficulty: 'medium',
    subtopics: ['binary-search', 'answer-space'],
    statement: 'Koko must finish all banana piles within h hours, eating at an integer rate k bananas per hour. In each hour she chooses one pile and eats up to k bananas from it. Return the smallest feasible k.',
    inputFormat: 'Line 1: JSON positive integer array piles\nLine 2: integer h',
    outputFormat: 'Single integer: minimum eating rate',
    constraints: '1 <= piles.length <= 10000\n1 <= piles[i] <= 10^9\npiles.length <= h <= 10^9',
    timeComplexity: 'O(n log(max pile))', spaceComplexity: 'O(1)',
    name: 'minEatingSpeed', params: [['piles', 'int[]'], ['h', 'int']], returnType: 'int',
    sampleTests: [
      { input: '[3,6,7,11]\n8', expectedOutput: '4', explanation: 'At rate 4, all piles finish in eight hours.' },
      { input: '[30,11,23,4,20]\n5', expectedOutput: '30', explanation: 'Only rate 30 can finish these five piles in five hours.' },
    ],
    hiddenTests: [
      { input: '[30,11,23,4,20]\n6', expectedOutput: '23' },
      { input: '[312884470]\n312884469', expectedOutput: '2' },
      { input: '[1,1,1,1]\n8', expectedOutput: '1' },
      { input: '[1000000000,1000000000]\n3', expectedOutput: '1000000000' },
    ],
    code: `var minEatingSpeed = function(piles, h) {
  let l = 1, r = Math.max(...piles);
  while (l < r) {
    const k = Math.floor((l + r) / 2);
    let hours = 0;
    for (const pile of piles) hours += Math.ceil(pile / k);
    if (hours <= h) r = k; else l = k + 1;
  }
  return l;
};`,
  }),
  problem({
    title: 'Find Peak Element', slug: 'requested-find-peak-element', category: searching, difficulty: 'medium',
    subtopics: ['binary-search', 'slope'],
    statement: 'Return the index of any element strictly greater than its existing neighbors. Treat values outside either array boundary as negative infinity. The input guarantees at least one peak.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'Single integer index of a peak',
    constraints: '1 <= nums.length <= 1000\n-2^31 <= nums[i] <= 2^31 - 1\nAdjacent values are distinct.',
    timeComplexity: 'O(log n)', spaceComplexity: 'O(1)',
    name: 'findPeakElement', params: [['nums', 'int[]']], returnType: 'int',
    sampleTests: [
      { input: '[1,2,3,1]', expectedOutput: '2', explanation: 'The value 3 is greater than both neighbors.' },
      { input: '[1,2,1,3,5,6,4]', expectedOutput: '5', explanation: 'The value 6 is a valid peak.' },
    ],
    hiddenTests: [
      { input: '[1]', expectedOutput: '0' },
      { input: '[2,1]', expectedOutput: '0' },
      { input: '[1,2]', expectedOutput: '1' },
      { input: '[1,3,2,4,1]', expectedOutput: '3' },
    ],
    code: `var findPeakElement = function(nums) {
  let l = 0, r = nums.length - 1;
  while (l < r) {
    const m = (l + r) >> 1;
    if (nums[m] > nums[m + 1]) r = m; else l = m + 1;
  }
  return l;
};`,
  }),
  problem({
    title: 'Median of Two Sorted Arrays', slug: 'requested-median-two-sorted-arrays', category: searching, difficulty: 'hard',
    subtopics: ['binary-search', 'partition'],
    statement: 'Return the median of two individually sorted arrays as a number. The combined input contains at least one value, and the algorithm must run in logarithmic time in the length of the shorter array.',
    inputFormat: 'Line 1: JSON sorted integer array nums1\nLine 2: JSON sorted integer array nums2',
    outputFormat: 'JSON number: combined median',
    constraints: '0 <= nums1.length, nums2.length <= 1000\n1 <= nums1.length + nums2.length <= 2000\n-10^6 <= nums[i] <= 10^6',
    timeComplexity: 'O(log(min(m,n)))', spaceComplexity: 'O(1)',
    name: 'findMedianSortedArrays', params: [['nums1', 'int[]'], ['nums2', 'int[]']], returnType: 'double',
    sampleTests: [
      { input: '[1,3]\n[2]', expectedOutput: '2', explanation: 'The merged order is [1,2,3].' },
      { input: '[1,2]\n[3,4]', expectedOutput: '2.5', explanation: 'The two middle values are 2 and 3.' },
    ],
    hiddenTests: [
      { input: '[]\n[1]', expectedOutput: '1' },
      { input: '[2]\n[]', expectedOutput: '2' },
      { input: '[0,0]\n[0,0]', expectedOutput: '0' },
      { input: '[1,4,7]\n[2,3,5,6]', expectedOutput: '4' },
    ],
    code: `var findMedianSortedArrays = function(nums1, nums2) {
  if (nums1.length > nums2.length) return findMedianSortedArrays(nums2, nums1);
  const m = nums1.length, n = nums2.length;
  let lo = 0, hi = m;
  while (lo <= hi) {
    const i = (lo + hi) >> 1, j = Math.floor((m + n + 1) / 2) - i;
    const leftA = i === 0 ? -Infinity : nums1[i - 1];
    const rightA = i === m ? Infinity : nums1[i];
    const leftB = j === 0 ? -Infinity : nums2[j - 1];
    const rightB = j === n ? Infinity : nums2[j];
    if (leftA <= rightB && leftB <= rightA) {
      if ((m + n) % 2) return Math.max(leftA, leftB);
      return (Math.max(leftA, leftB) + Math.min(rightA, rightB)) / 2;
    }
    if (leftA > rightB) hi = i - 1; else lo = i + 1;
  }
  return 0;
};`,
  }),
  problem({
    title: 'Aggressive Cows', slug: 'requested-aggressive-cows', category: searching, difficulty: 'hard',
    subtopics: ['binary-search', 'greedy-placement'],
    statement: 'Place c cows into distinct stalls at integer coordinates. Maximize the minimum distance between any two placed cows. Return that maximum minimum distance.',
    inputFormat: 'Line 1: JSON integer array stalls\nLine 2: integer c',
    outputFormat: 'Single integer: largest achievable minimum distance',
    constraints: '2 <= stalls.length <= 100000\n2 <= c <= stalls.length\n0 <= stalls[i] <= 10^9',
    timeComplexity: 'O(n log(range))', spaceComplexity: 'O(n) for sorting',
    name: 'aggressiveCows', params: [['stalls', 'int[]'], ['c', 'int']], returnType: 'int',
    sampleTests: [
      { input: '[1,2,4,8,9]\n3', expectedOutput: '3', explanation: 'Positions 1, 4, and 8 have minimum gap 3.' },
      { input: '[10,1,2,7,5]\n3', expectedOutput: '4', explanation: 'Sorted stalls permit placements at 1, 5, and 10.' },
    ],
    hiddenTests: [
      { input: '[1,2]\n2', expectedOutput: '1' },
      { input: '[0,10,20,30]\n2', expectedOutput: '30' },
      { input: '[4,1,8,2,9,12]\n4', expectedOutput: '3' },
      { input: '[1,3,5,7,9]\n3', expectedOutput: '4' },
    ],
    code: `var aggressiveCows = function(stalls, c) {
  stalls.sort((a, b) => a - b);
  function possible(distance) {
    let placed = 1, last = stalls[0];
    for (let i = 1; i < stalls.length; i++) {
      if (stalls[i] - last >= distance) { placed++; last = stalls[i]; }
    }
    return placed >= c;
  }
  let lo = 0, hi = stalls[stalls.length - 1] - stalls[0];
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (possible(mid)) lo = mid; else hi = mid - 1;
  }
  return lo;
};`,
  }),
  problem({
    title: 'Split Array Largest Sum', slug: 'requested-split-array-largest-sum', category: searching, difficulty: 'hard',
    subtopics: ['binary-search', 'greedy-partition'],
    statement: 'Split a nonempty array of nonnegative values into exactly m nonempty contiguous parts. Minimize the largest part sum and return that minimum possible largest sum.',
    inputFormat: 'Line 1: JSON nonnegative integer array nums\nLine 2: integer m',
    outputFormat: 'Single integer: minimum possible largest part sum',
    constraints: '1 <= nums.length <= 1000\n0 <= nums[i] <= 10^6\n1 <= m <= nums.length',
    timeComplexity: 'O(n log(sum(nums)))', spaceComplexity: 'O(1)',
    name: 'splitArray', params: [['nums', 'int[]'], ['m', 'int']], returnType: 'int',
    sampleTests: [
      { input: '[7,2,5,10,8]\n2', expectedOutput: '18', explanation: 'The split [7,2,5] and [10,8] has largest sum 18.' },
      { input: '[1,2,3,4,5]\n2', expectedOutput: '9', explanation: 'The split [1,2,3] and [4,5] has largest sum 9.' },
    ],
    hiddenTests: [
      { input: '[1,4,4]\n3', expectedOutput: '4' },
      { input: '[0,0,0]\n2', expectedOutput: '0' },
      { input: '[2,3,1,2,4,3]\n3', expectedOutput: '6' },
      { input: '[10,1,1,1]\n2', expectedOutput: '10' },
    ],
    code: `var splitArray = function(nums, m) {
  let lo = Math.max(...nums), hi = nums.reduce((a, b) => a + b, 0);
  function needed(limit) {
    let groups = 1, sum = 0;
    for (const x of nums) {
      if (sum + x > limit) { groups++; sum = x; } else sum += x;
    }
    return groups;
  }
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (needed(mid) <= m) hi = mid; else lo = mid + 1;
  }
  return lo;
};`,
  }),

  (activeSection = 'linked-list', problem({
    title: 'Reverse Linked List', slug: 'requested-reverse-linked-list', category: lists, difficulty: 'easy',
    subtopics: ['linked-list', 'reversal'],
    statement: 'Given a singly linked list head, reverse every link and return the new head. The input and result are represented as JSON arrays of node values.',
    inputFormat: 'Line 1: JSON array of linked-list node values',
    outputFormat: 'JSON array of reversed linked-list node values',
    constraints: '0 <= nodes <= 5000\n-5000 <= Node.val <= 5000',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'reverseList', params: [['head', 'ListNode']], returnType: 'ListNode',
    sampleTests: [
      { input: '[1,2,3,4,5]', expectedOutput: '[5,4,3,2,1]', explanation: 'The links are reversed from the original order.' },
      { input: '[1,2]', expectedOutput: '[2,1]', explanation: 'The second node becomes the head.' },
    ],
    hiddenTests: [
      { input: '[]', expectedOutput: '[]' },
      { input: '[42]', expectedOutput: '[42]' },
      { input: '[-1,0,1]', expectedOutput: '[1,0,-1]' },
      { input: '[9,8,7,6,5,4]', expectedOutput: '[4,5,6,7,8,9]' },
    ],
    code: `var reverseList = function(head) {
  let prev = null, cur = head;
  while (cur) { const next = cur.next; cur.next = prev; prev = cur; cur = next; }
  return prev;
};`,
  })),
  problem({
    title: 'Middle of Linked List', slug: 'requested-middle-of-linked-list', category: lists, difficulty: 'easy',
    subtopics: ['linked-list', 'fast-slow-pointers'],
    statement: 'Return the node at the middle of a nonempty singly linked list. When the list has even length, return the second of its two middle nodes.',
    inputFormat: 'Line 1: JSON array of linked-list node values',
    outputFormat: 'JSON array starting at the returned middle node',
    constraints: '1 <= nodes <= 100\n1 <= Node.val <= 100',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'middleNode', params: [['head', 'ListNode']], returnType: 'ListNode',
    sampleTests: [
      { input: '[1,2,3,4,5]', expectedOutput: '[3,4,5]', explanation: 'Node 3 is the middle.' },
      { input: '[1,2,3,4,5,6]', expectedOutput: '[4,5,6]', explanation: 'For an even length, the second middle is returned.' },
    ],
    hiddenTests: [
      { input: '[1]', expectedOutput: '[1]' },
      { input: '[1,2]', expectedOutput: '[2]' },
      { input: '[10,20,30]', expectedOutput: '[20,30]' },
      { input: '[7,8,9,10]', expectedOutput: '[9,10]' },
    ],
    code: `var middleNode = function(head) {
  let slow = head, fast = head;
  while (fast && fast.next) { slow = slow.next; fast = fast.next.next; }
  return slow;
};`,
  }),
  problem({
    title: 'Merge Two Sorted Lists', slug: 'requested-merge-two-sorted-lists', category: lists, difficulty: 'easy',
    subtopics: ['linked-list', 'merge'],
    statement: 'Given the heads of two sorted singly linked lists, merge their nodes into one nondecreasing list and return its head. JSON arrays encode the two input lists and the merged result.',
    inputFormat: 'Line 1: JSON array for list1\nLine 2: JSON array for list2',
    outputFormat: 'JSON array of merged node values',
    constraints: '0 <= list1.length, list2.length <= 500\n-100 <= Node.val <= 100\nBoth lists are sorted.',
    timeComplexity: 'O(n + m)', spaceComplexity: 'O(1) new list nodes',
    name: 'mergeTwoLists', params: [['list1', 'ListNode'], ['list2', 'ListNode']], returnType: 'ListNode',
    sampleTests: [
      { input: '[1,2,4]\n[1,3,4]', expectedOutput: '[1,1,2,3,4,4]', explanation: 'The values are merged in nondecreasing order.' },
      { input: '[]\n[0]', expectedOutput: '[0]', explanation: 'An empty list contributes no nodes.' },
    ],
    hiddenTests: [
      { input: '[]\n[]', expectedOutput: '[]' },
      { input: '[1,5,9]\n[2,3,6]', expectedOutput: '[1,2,3,5,6,9]' },
      { input: '[-10,-5]\n[-7,-3]', expectedOutput: '[-10,-7,-5,-3]' },
      { input: '[1,2,3]\n[]', expectedOutput: '[1,2,3]' },
    ],
    code: `var mergeTwoLists = function(list1, list2) {
  const dummy = new ListNode(0);
  let tail = dummy;
  while (list1 && list2) {
    if (list1.val <= list2.val) { tail.next = list1; list1 = list1.next; }
    else { tail.next = list2; list2 = list2.next; }
    tail = tail.next;
  }
  tail.next = list1 || list2;
  return dummy.next;
};`,
  }),
  problem({
    title: 'Linked List Cycle', slug: 'requested-linked-list-cycle', category: lists, difficulty: 'easy',
    subtopics: ['linked-list', 'cycle-detection'],
    statement: 'A singly linked list is provided as node values plus a cycle entry index. Index -1 means the tail ends normally; otherwise the tail points back to the node at that zero-based index. Return whether the list contains a cycle.',
    inputFormat: 'Line 1: JSON array of node values\nLine 2: integer cycleAt, or -1 when there is no cycle',
    outputFormat: 'JSON boolean',
    constraints: '0 <= nodes <= 10000\n-1 <= cycleAt < nodes',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'hasCycle', params: [['head', 'ListNode'], ['cycleAt', 'int']], returnType: 'bool',
    sampleTests: [
      { input: '[3,2,0,-4]\n1', expectedOutput: 'true', explanation: 'The tail points back to node index 1.' },
      { input: '[1,2]\n-1', expectedOutput: 'false', explanation: 'The tail has no backward link.' },
    ],
    hiddenTests: [
      { input: '[]\n-1', expectedOutput: 'false' },
      { input: '[1]\n-1', expectedOutput: 'false' },
      { input: '[1]\n0', expectedOutput: 'true' },
      { input: '[1,2,3,4]\n0', expectedOutput: 'true' },
    ],
    code: `var hasCycle = function(head, cycleAt) {
  if (head && cycleAt >= 0) {
    let entry = head, tail = head;
    for (let i = 0; i < cycleAt; i++) entry = entry.next;
    while (tail.next) tail = tail.next;
    tail.next = entry;
  }
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next; fast = fast.next.next;
    if (slow === fast) return true;
  }
  return false;
};`,
  }),
  problem({
    title: 'Remove Nth Node From End', slug: 'requested-remove-nth-node-from-end', category: lists, difficulty: 'medium',
    subtopics: ['linked-list', 'two-pointers'],
    statement: 'Remove the node that is the nth node from the end of a singly linked list, then return the list head. The input guarantees 1 <= n <= list length.',
    inputFormat: 'Line 1: JSON array of node values\nLine 2: integer n',
    outputFormat: 'JSON array of remaining linked-list values',
    constraints: '1 <= nodes <= 30000\n1 <= n <= nodes\n0 <= Node.val <= 100',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'removeNthFromEnd', params: [['head', 'ListNode'], ['n', 'int']], returnType: 'ListNode',
    sampleTests: [
      { input: '[1,2,3,4,5]\n2', expectedOutput: '[1,2,3,5]', explanation: 'The second node from the end, 4, is removed.' },
      { input: '[1]\n1', expectedOutput: '[]', explanation: 'Removing the only node leaves an empty list.' },
    ],
    hiddenTests: [
      { input: '[1,2]\n1', expectedOutput: '[1]' },
      { input: '[1,2]\n2', expectedOutput: '[2]' },
      { input: '[1,2,3]\n3', expectedOutput: '[2,3]' },
      { input: '[5,4,3,2,1]\n1', expectedOutput: '[5,4,3,2]' },
    ],
    code: `var removeNthFromEnd = function(head, n) {
  const dummy = new ListNode(0, head);
  let fast = dummy, slow = dummy;
  for (let i = 0; i < n; i++) fast = fast.next;
  while (fast.next) { fast = fast.next; slow = slow.next; }
  slow.next = slow.next.next;
  return dummy.next;
};`,
  }),
  problem({
    title: 'Add Two Numbers', slug: 'requested-add-two-numbers', category: lists, difficulty: 'medium',
    subtopics: ['linked-list', 'carry-arithmetic'],
    statement: 'Each linked list stores a nonnegative integer in reverse digit order, with one digit per node. Add the represented numbers and return a new list in the same reverse order. Inputs may contain zero.',
    inputFormat: 'Line 1: JSON array of digits for number one, least significant first\nLine 2: JSON array of digits for number two, least significant first',
    outputFormat: 'JSON array of result digits, least significant first',
    constraints: '1 <= list length <= 100\n0 <= Node.val <= 9\nEach list is a valid reversed decimal representation.',
    timeComplexity: 'O(max(n,m))', spaceComplexity: 'O(max(n,m)) for the result',
    name: 'addTwoNumbers', params: [['l1', 'ListNode'], ['l2', 'ListNode']], returnType: 'ListNode',
    sampleTests: [
      { input: '[2,4,3]\n[5,6,4]', expectedOutput: '[7,0,8]', explanation: '342 + 465 equals 807, stored in reverse.' },
      { input: '[0]\n[0]', expectedOutput: '[0]', explanation: 'Adding zero to zero yields zero.' },
    ],
    hiddenTests: [
      { input: '[9,9,9,9,9,9,9]\n[9,9,9,9]', expectedOutput: '[8,9,9,9,0,0,0,1]' },
      { input: '[1]\n[9,9]', expectedOutput: '[0,0,1]' },
      { input: '[5]\n[5]', expectedOutput: '[0,1]' },
      { input: '[0,1]\n[0,1]', expectedOutput: '[0,2]' },
    ],
    code: `var addTwoNumbers = function(l1, l2) {
  const dummy = new ListNode(0);
  let tail = dummy, carry = 0;
  while (l1 || l2 || carry) {
    const sum = (l1 ? l1.val : 0) + (l2 ? l2.val : 0) + carry;
    tail.next = new ListNode(sum % 10);
    tail = tail.next; carry = Math.floor(sum / 10);
    if (l1) l1 = l1.next;
    if (l2) l2 = l2.next;
  }
  return dummy.next;
};`,
  }),
  problem({
    title: 'Reorder List', slug: 'requested-reorder-list', category: lists, difficulty: 'medium',
    subtopics: ['linked-list', 'reversal', 'merge'],
    statement: 'Rearrange a list from L0 -> L1 -> ... -> Ln into L0 -> Ln -> L1 -> Ln-1 and continue alternating inward. Return the modified head; do not create replacement nodes.',
    inputFormat: 'Line 1: JSON array of linked-list node values',
    outputFormat: 'JSON array of reordered node values',
    constraints: '1 <= nodes <= 50000\n1 <= Node.val <= 1000',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'reorderList', params: [['head', 'ListNode']], returnType: 'ListNode',
    sampleTests: [
      { input: '[1,2,3,4]', expectedOutput: '[1,4,2,3]', explanation: 'The outermost last node is interleaved after the head.' },
      { input: '[1,2,3,4,5]', expectedOutput: '[1,5,2,4,3]', explanation: 'Nodes alternate from the beginning and end.' },
    ],
    hiddenTests: [
      { input: '[1]', expectedOutput: '[1]' },
      { input: '[1,2]', expectedOutput: '[1,2]' },
      { input: '[1,2,3]', expectedOutput: '[1,3,2]' },
      { input: '[1,2,3,4,5,6]', expectedOutput: '[1,6,2,5,3,4]' },
    ],
    code: `var reorderList = function(head) {
  if (!head || !head.next) return head;
  let slow = head, fast = head;
  while (fast.next && fast.next.next) { slow = slow.next; fast = fast.next.next; }
  let second = slow.next; slow.next = null;
  let prev = null;
  while (second) { const next = second.next; second.next = prev; prev = second; second = next; }
  let first = head; second = prev;
  while (second) {
    const a = first.next, b = second.next;
    first.next = second; second.next = a;
    first = a; second = b;
  }
  return head;
};`,
  }),
  problem({
    title: 'Copy List with Random Pointer', slug: 'requested-copy-random-pointer-list', category: lists, difficulty: 'medium',
    subtopics: ['linked-list', 'hash-map', 'deep-copy'],
    statement: 'Each node has a next pointer and a random pointer that targets any node in the list or null. Copy the list so every copied node is new, next links preserve order, and random links target the corresponding copied nodes. Node values may repeat. The random-index array uses -1 for null.',
    inputFormat: 'Line 1: JSON array of node values\nLine 2: JSON integer array randomIndex; each entry is a target index or -1',
    outputFormat: 'JSON array of copied node values in next-pointer order',
    constraints: '0 <= nodes <= 1000\n-10000 <= Node.val <= 10000\nrandomIndex.length equals nodes; each entry is -1 or a valid index.',
    timeComplexity: 'O(n)', spaceComplexity: 'O(n)',
    name: 'copyRandomList', params: [['head', 'ListNode'], ['randomIndex', 'int[]']], returnType: 'ListNode',
    sampleTests: [
      { input: '[7,13,11,10,1]\n[-1,0,4,2,0]', expectedOutput: '[7,13,11,10,1]', explanation: 'The clone preserves node order and copies values.' },
      { input: '[1,2]\n[1,1]', expectedOutput: '[1,2]', explanation: 'Both random links refer to the second node in the clone.' },
    ],
    hiddenTests: [
      { input: '[]\n[]', expectedOutput: '[]' },
      { input: '[5]\n[-1]', expectedOutput: '[5]' },
      { input: '[3,3,4]\n[2,0,-1]', expectedOutput: '[3,3,4]' },
      { input: '[-1,0,8,8]\n[3,-1,1,0]', expectedOutput: '[-1,0,8,8]' },
    ],
    code: `var copyRandomList = function(head, randomIndex) {
  const nodes = [];
  for (let cur = head; cur; cur = cur.next) nodes.push(cur);
  for (let i = 0; i < nodes.length; i++) nodes[i].random = randomIndex[i] < 0 ? null : nodes[randomIndex[i]];
  const copies = nodes.map((node) => new ListNode(node.val));
  for (let i = 0; i < copies.length; i++) {
    copies[i].next = copies[i + 1] || null;
    const target = randomIndex[i];
    copies[i].random = target < 0 ? null : copies[target];
  }
  return copies[0] || null;
};`,
  }),
  problem({
    title: 'Reverse Nodes in K-Group', slug: 'requested-reverse-nodes-k-group', category: lists, difficulty: 'hard',
    subtopics: ['linked-list', 'reversal'],
    statement: 'Reverse the list in consecutive groups of k nodes. If the final group contains fewer than k nodes, leave it in its original order. Return the modified list head.',
    inputFormat: 'Line 1: JSON array of linked-list node values\nLine 2: integer k',
    outputFormat: 'JSON array of resulting node values',
    constraints: '1 <= nodes <= 5000\n1 <= k <= nodes\n-1000 <= Node.val <= 1000',
    timeComplexity: 'O(n)', spaceComplexity: 'O(1)',
    name: 'reverseKGroup', params: [['head', 'ListNode'], ['k', 'int']], returnType: 'ListNode',
    sampleTests: [
      { input: '[1,2,3,4,5]\n2', expectedOutput: '[2,1,4,3,5]', explanation: 'Each complete pair is reversed; the final node stays put.' },
      { input: '[1,2,3,4,5]\n3', expectedOutput: '[3,2,1,4,5]', explanation: 'The first complete group reverses and the tail remains unchanged.' },
    ],
    hiddenTests: [
      { input: '[1]\n1', expectedOutput: '[1]' },
      { input: '[1,2,3,4]\n4', expectedOutput: '[4,3,2,1]' },
      { input: '[1,2,3,4,5,6]\n2', expectedOutput: '[2,1,4,3,6,5]' },
      { input: '[1,2,3]\n1', expectedOutput: '[1,2,3]' },
    ],
    code: `var reverseKGroup = function(head, k) {
  const dummy = new ListNode(0, head);
  let groupPrev = dummy;
  while (true) {
    let kth = groupPrev;
    for (let i = 0; i < k && kth; i++) kth = kth.next;
    if (!kth) break;
    const groupNext = kth.next;
    let prev = groupNext, cur = groupPrev.next;
    while (cur !== groupNext) { const next = cur.next; cur.next = prev; prev = cur; cur = next; }
    const oldStart = groupPrev.next;
    groupPrev.next = kth;
    groupPrev = oldStart;
  }
  return dummy.next;
};`,
  }),
  problem({
    title: 'Merge K Sorted Lists', slug: 'requested-merge-k-sorted-lists', category: lists, difficulty: 'hard',
    subtopics: ['linked-list', 'divide-and-conquer', 'merge'],
    statement: 'Merge an array of k sorted singly linked lists into one sorted list and return its head. Reuse the nodes where possible; an empty input or empty members are allowed.',
    inputFormat: 'Line 1: JSON array of sorted JSON node-value arrays',
    outputFormat: 'JSON array of all node values in sorted order',
    constraints: '0 <= k <= 10000\n0 <= total nodes <= 10000\n-10000 <= Node.val <= 10000',
    timeComplexity: 'O(N log k)', spaceComplexity: 'O(1) extra list nodes',
    name: 'mergeKLists', params: [['lists', 'int[][]']], returnType: 'ListNode',
    sampleTests: [
      { input: '[[1,4,5],[1,3,4],[2,6]]', expectedOutput: '[1,1,2,3,4,4,5,6]', explanation: 'All values from the three sorted inputs are merged.' },
      { input: '[]', expectedOutput: '[]', explanation: 'There are no lists to merge.' },
    ],
    hiddenTests: [
      { input: '[[],[1]]', expectedOutput: '[1]' },
      { input: '[[1,2,3]]', expectedOutput: '[1,2,3]' },
      { input: '[[-5,-1],[0,4],[2,3]]', expectedOutput: '[-5,-1,0,2,3,4]' },
      { input: '[[],[],[]]', expectedOutput: '[]' },
    ],
    code: `var mergeKLists = function(lists) {
      lists = lists.map((values) => {
        const dummy = new ListNode(0);
        let tail = dummy;
        for (const value of values) { tail.next = new ListNode(value); tail = tail.next; }
        return dummy.next;
      });
  if (!lists.length) return null;
  function merge(a, b) {
    const dummy = new ListNode(0);
    let tail = dummy;
    while (a && b) {
      if (a.val <= b.val) { tail.next = a; a = a.next; }
      else { tail.next = b; b = b.next; }
      tail = tail.next;
    }
    tail.next = a || b;
    return dummy.next;
  }
  let step = 1;
  while (step < lists.length) {
    for (let i = 0; i + step < lists.length; i += step * 2) lists[i] = merge(lists[i], lists[i + step]);
    step *= 2;
  }
  return lists[0] || null;
};`,
  }),
];
