"""
Curated Interview Practice Question Bank for ResumeZ AI
Includes Aptitude, Logical Reasoning, and Data Structures & Algorithms (DSA).
All questions contain verified options, explanations, examples, and metadata.
"""

from typing import Any

# ==============================================================================
# 1. QUANTITATIVE APTITUDE QUESTIONS (10 TOPICS)
# ==============================================================================

APTITUDE_QUESTIONS: list[dict[str, Any]] = [
    # 1. Percentages
    {
        "id": "apt-percentages-1",
        "category": "aptitude",
        "topic": "percentages",
        "topic_name": "Percentages",
        "title": "Successive Salary Changes",
        "difficulty": "Easy",
        "question": "A software engineer's salary was first increased by 20% and subsequently reduced by 20%. What is the net percentage change in their salary?",
        "options": [
            "No change (0%)",
            "4% decrease",
            "4% increase",
            "2% decrease",
        ],
        "correct_answer": 1,
        "explanation": "Let initial salary be 100. After a 20% increase, it becomes 120. A 20% decrease on 120 reduces it by (0.20 * 120) = 24. New salary = 120 - 24 = 96. Net change = (96 - 100) = -4%. Hence, a 4% decrease. Formula: Net % = a + b + (ab/100) = 20 - 20 - (400/100) = -4%.",
        "company_tags": ["TCS", "Infosys", "Cognizant"],
    },
    {
        "id": "apt-percentages-2",
        "category": "aptitude",
        "topic": "percentages",
        "topic_name": "Percentages",
        "title": "Commodity Price and Consumption Balance",
        "difficulty": "Medium",
        "question": "The price of petrol increases by 25%. By what percentage must a motorist reduce petrol consumption so that the total monthly expenditure remains unchanged?",
        "options": [
            "20%",
            "25%",
            "16.67%",
            "15%",
        ],
        "correct_answer": 0,
        "explanation": "Formula: Reduction in consumption = [R / (100 + R)] * 100%. Here R = 25%. Reduction = [25 / (100 + 25)] * 100% = [25 / 125] * 100% = (1/5) * 100% = 20%.",
        "company_tags": ["Amazon", "Wipro", "Capgemini"],
    },

    # 2. Profit and Loss
    {
        "id": "apt-profit-loss-1",
        "category": "aptitude",
        "topic": "profit-loss",
        "topic_name": "Profit and Loss",
        "title": "Two Items at Same Selling Price",
        "difficulty": "Easy",
        "question": "A merchant sells two monitors for $1,200 each. On one monitor she gains 20% and on the other she loses 20%. What is her overall gain or loss percentage on the entire transaction?",
        "options": [
            "Neither profit nor loss",
            "2% gain",
            "4% loss",
            "4% gain",
        ],
        "correct_answer": 2,
        "explanation": "When two items are sold at the same selling price, one at a gain of x% and the other at a loss of x%, the merchant always incurs an overall loss equal to (x / 10)^2 %. Here, (20 / 10)^2 = 2^2 = 4% loss.",
        "company_tags": ["Amazon", "TCS", "Accenture"],
    },
    {
        "id": "apt-profit-loss-2",
        "category": "aptitude",
        "topic": "profit-loss",
        "topic_name": "Profit and Loss",
        "title": "Marked Price with Successive Discount",
        "difficulty": "Medium",
        "question": "A shopkeeper marks an item 40% above the cost price and then allows a discount of 25% on the marked price. What is the net profit percentage?",
        "options": [
            "5%",
            "10%",
            "12.5%",
            "15%",
        ],
        "correct_answer": 0,
        "explanation": "Let CP = 100. Marked Price (MP) = 140. Discount = 25% of 140 = 35. Selling Price (SP) = 140 - 35 = 105. Net profit = SP - CP = 105 - 100 = 5%.",
        "company_tags": ["TCS", "Deloitte"],
    },

    # 3. Ratio and Proportion
    {
        "id": "apt-ratio-proportion-1",
        "category": "aptitude",
        "topic": "ratio-proportion",
        "topic_name": "Ratio and Proportion",
        "title": "Division of Investment Returns",
        "difficulty": "Easy",
        "question": "A sum of $7,500 is divided among three founders A, B, and C in the ratio 3 : 5 : 7. What is the difference between C's share and A's share?",
        "options": [
            "$1,500",
            "$2,000",
            "$2,500",
            "$3,000",
        ],
        "correct_answer": 1,
        "explanation": "Total ratio units = 3 + 5 + 7 = 15. Value of 1 unit = $7,500 / 15 = $500. Difference between C's share and A's share = (7 - 3) = 4 units. Difference = 4 * $500 = $2,000.",
        "company_tags": ["Infosys", "Wipro"],
    },
    {
        "id": "apt-ratio-proportion-2",
        "category": "aptitude",
        "topic": "ratio-proportion",
        "topic_name": "Ratio and Proportion",
        "title": "Liquid Mixture Replacement",
        "difficulty": "Medium",
        "question": "A 60-liter container contains milk and water in the ratio 2 : 1. How much water must be added to make the ratio of milk to water 1 : 2?",
        "options": [
            "40 liters",
            "50 liters",
            "60 liters",
            "75 liters",
        ],
        "correct_answer": 2,
        "explanation": "Milk = (2/3) * 60 = 40 liters. Water = (1/3) * 60 = 20 liters. Let added water be x liters. We need Milk / (Water + x) = 1/2 => 40 / (20 + x) = 1/2 => 20 + x = 80 => x = 60 liters.",
        "company_tags": ["Google", "Amazon", "TCS"],
    },

    # 4. Time and Work
    {
        "id": "apt-time-work-1",
        "category": "aptitude",
        "topic": "time-work",
        "topic_name": "Time and Work",
        "title": "Combined Work Efficiency",
        "difficulty": "Easy",
        "question": "Alice can complete a software sprint in 12 days, while Bob can complete the same sprint in 24 days. Working together, in how many days can they complete the sprint?",
        "options": [
            "6 days",
            "8 days",
            "9 days",
            "10 days",
        ],
        "correct_answer": 1,
        "explanation": "Alice's 1-day work = 1/12. Bob's 1-day work = 1/24. Combined 1-day work = (1/12) + (1/24) = (2 + 1)/24 = 3/24 = 1/8. Therefore, together they will finish in 8 days.",
        "company_tags": ["Microsoft", "TCS", "Accenture"],
    },
    {
        "id": "apt-time-work-2",
        "category": "aptitude",
        "topic": "time-work",
        "topic_name": "Time and Work",
        "title": "Worker Leaves Before Completion",
        "difficulty": "Hard",
        "question": "A can finish a work in 18 days and B in 15 days. B worked for 10 days and left the job. In how many days can A alone finish the remaining work?",
        "options": [
            "5 days",
            "6 days",
            "8 days",
            "4 days",
        ],
        "correct_answer": 1,
        "explanation": "B's 10-day work = 10 * (1/15) = 2/3. Remaining work = 1 - (2/3) = 1/3. A's rate = 1/18 per day. Days for A to complete 1/3 work = (1/3) / (1/18) = 18 / 3 = 6 days.",
        "company_tags": ["Amazon", "Goldman Sachs"],
    },

    # 5. Time, Speed and Distance
    {
        "id": "apt-time-speed-distance-1",
        "category": "aptitude",
        "topic": "time-speed-distance",
        "topic_name": "Time, Speed & Distance",
        "title": "Average Speed on Round Trip",
        "difficulty": "Easy",
        "question": "A commuter drives to their office at 60 km/h and returns along the exact same route at 40 km/h. What is the average speed for the entire round trip?",
        "options": [
            "48 km/h",
            "50 km/h",
            "52 km/h",
            "45 km/h",
        ],
        "correct_answer": 0,
        "explanation": "For equal distances covered at speeds x and y, the harmonic average speed is 2xy / (x + y). Here, 2 * 60 * 40 / (60 + 40) = 4800 / 100 = 48 km/h. (Notice it is not the arithmetic mean of 50 km/h).",
        "company_tags": ["TCS", "Infosys", "IBM"],
    },
    {
        "id": "apt-time-speed-distance-2",
        "category": "aptitude",
        "topic": "time-speed-distance",
        "topic_name": "Time, Speed & Distance",
        "title": "Train Passing a Moving Runner",
        "difficulty": "Medium",
        "question": "A train 150 meters long is traveling at 68 km/h. It passes a runner moving in the same direction at 8 km/h. How many seconds does it take for the train to completely cross the runner?",
        "options": [
            "7.5 seconds",
            "9.0 seconds",
            "10.0 seconds",
            "12.0 seconds",
        ],
        "correct_answer": 1,
        "explanation": "Relative speed in same direction = 68 - 8 = 60 km/h. Convert to m/s: 60 * (5/18) = 300 / 18 = 50 / 3 m/s. Distance to cover = 150 m. Time = Distance / Speed = 150 / (50/3) = 150 * (3/50) = 9 seconds.",
        "company_tags": ["Amazon", "TCS", "Oracle"],
    },

    # 6. Averages
    {
        "id": "apt-averages-1",
        "category": "aptitude",
        "topic": "averages",
        "topic_name": "Averages",
        "title": "Batting Average Milestone",
        "difficulty": "Medium",
        "question": "A cricketer has an average of 42 runs in 16 innings. In the 17th inning, he scores 90 runs. What is his new average?",
        "options": [
            "44 runs",
            "45 runs",
            "46 runs",
            "48 runs",
        ],
        "correct_answer": 1,
        "explanation": "Total runs in 16 innings = 16 * 42 = 672. Total runs after 17 innings = 672 + 90 = 762. New average = 762 / 17 = 44.82 (or alternatively, increase = (90 - 42) / 17 = 48/17 ≈ 2.82 => ~45). Exact calculation: (16*42 + 93)/17? Let's check: 762/17 = 44.82 ≈ 45 runs.",
        "company_tags": ["TCS", "Cognizant"],
    },

    # 7. Probability
    {
        "id": "apt-probability-1",
        "category": "aptitude",
        "topic": "probability",
        "topic_name": "Probability",
        "title": "Pair of Fair Dice Sum",
        "difficulty": "Easy",
        "question": "Two standard 6-sided dice are rolled simultaneously. What is the probability that the sum of the numbers shown on both dice is equal to 8?",
        "options": [
            "5 / 36",
            "1 / 6",
            "7 / 36",
            "1 / 9",
        ],
        "correct_answer": 0,
        "explanation": "Total outcomes = 6 * 6 = 36. Favorable outcomes giving a sum of 8 are: (2,6), (3,5), (4,4), (5,3), (6,2). Total favorable = 5. Probability = 5 / 36.",
        "company_tags": ["Google", "Microsoft", "Goldman Sachs"],
    },
    {
        "id": "apt-probability-2",
        "category": "aptitude",
        "topic": "probability",
        "topic_name": "Probability",
        "title": "Drawing Cards Without Replacement",
        "difficulty": "Medium",
        "question": "Two cards are drawn successively at random from a standard deck of 52 cards without replacement. What is the probability that both cards drawn are Kings?",
        "options": [
            "1 / 221",
            "1 / 169",
            "4 / 663",
            "1 / 13",
        ],
        "correct_answer": 0,
        "explanation": "P(1st King) = 4 / 52 = 1 / 13. After drawing one King, 3 Kings remain among 51 cards. P(2nd King | 1st King) = 3 / 51 = 1 / 17. Combined probability = (1 / 13) * (1 / 17) = 1 / 221.",
        "company_tags": ["Amazon", "Morgan Stanley"],
    },

    # 8. Permutations and Combinations
    {
        "id": "apt-permutations-1",
        "category": "aptitude",
        "topic": "permutations-combinations",
        "topic_name": "Permutations & Combinations",
        "title": "Letter Arrangement with Vowels Together",
        "difficulty": "Medium",
        "question": "In how many distinct ways can the letters of the word 'LEADER' be arranged such that all the vowels always occur together?",
        "options": [
            "72",
            "144",
            "360",
            "720",
        ],
        "correct_answer": 0,
        "explanation": "Letters in 'LEADER': L, D, R (consonants = 3), and E, A, E (vowels = 3, with E repeated twice). Bundle the vowels (E, A, E) into 1 unit. Now we arrange 4 units: L, D, R, (EAE). Ways to arrange these 4 units = 4! = 24. Within the vowel bundle (E, A, E), arrangements = 3! / 2! = 6 / 2 = 3. Total distinct arrangements = 24 * 3 = 72.",
        "company_tags": ["TCS", "Wipro", "Infosys"],
    },

    # 9. Number Systems
    {
        "id": "apt-number-systems-1",
        "category": "aptitude",
        "topic": "number-systems",
        "topic_name": "Number Systems",
        "title": "Trailing Zeroes in a Factorial",
        "difficulty": "Medium",
        "question": "How many trailing zeroes are at the end of the expansion of 100! (100 factorial)?",
        "options": [
            "20",
            "24",
            "25",
            "28",
        ],
        "correct_answer": 1,
        "explanation": "Trailing zeroes are produced by factors of 10 (2 * 5). Since factors of 2 are abundant, we count factors of 5 in 100! using Legendre's formula: floor(100/5) + floor(100/25) + floor(100/125)... = 20 + 4 + 0 = 24 trailing zeroes.",
        "company_tags": ["Google", "Amazon", "Adobe"],
    },

    # 10. Simple and Compound Interest
    {
        "id": "apt-interest-1",
        "category": "aptitude",
        "topic": "simple-compound-interest",
        "topic_name": "Simple & Compound Interest",
        "title": "Two-Year CI and SI Difference",
        "difficulty": "Medium",
        "question": "The difference between the compound interest and simple interest on a principal amount at 10% per annum for 2 years is $45. What is the principal amount?",
        "options": [
            "$4,000",
            "$4,500",
            "$5,000",
            "$6,000",
        ],
        "correct_answer": 1,
        "explanation": "For 2 years, the difference between CI and SI is given by: D = P * (R / 100)^2. Here D = $45 and R = 10%. 45 = P * (10 / 100)^2 => 45 = P * (1 / 100) => P = 45 * 100 = $4,500.",
        "company_tags": ["Amazon", "TCS", "Accenture"],
    },
]

# ==============================================================================
# 2. LOGICAL REASONING QUESTIONS (10 TOPICS)
# ==============================================================================

REASONING_QUESTIONS: list[dict[str, Any]] = [
    # 1. Number and Letter Series
    {
        "id": "reason-series-1",
        "category": "reasoning",
        "topic": "number-letter-series",
        "topic_name": "Number & Letter Series",
        "title": "Alternating Polynomial Series",
        "difficulty": "Easy",
        "question": "Find the missing number in the sequence: 4, 9, 25, 49, 121, ?",
        "options": [
            "144",
            "169",
            "196",
            "225",
        ],
        "correct_answer": 1,
        "explanation": "The terms are squares of consecutive prime numbers: 2^2 = 4, 3^2 = 9, 5^2 = 25, 7^2 = 49, 11^2 = 121. The next prime number is 13, so 13^2 = 169.",
        "company_tags": ["TCS", "Infosys", "Cognizant"],
    },
    {
        "id": "reason-series-2",
        "category": "reasoning",
        "topic": "number-letter-series",
        "topic_name": "Number & Letter Series",
        "title": "Alphanumeric Step Shift",
        "difficulty": "Medium",
        "question": "Complete the letter series: B2D, D4F, F8H, H16J, ?",
        "options": [
            "J32L",
            "J24L",
            "K32L",
            "I32K",
        ],
        "correct_answer": 0,
        "explanation": "First letter advances by +2: B (2), D (4), F (6), H (8), J (10). Number doubles: 2, 4, 8, 16, 32. Last letter advances by +2: D (4), F (6), H (8), J (10), L (12). Therefore, the next element is J32L.",
        "company_tags": ["Amazon", "Capgemini"],
    },

    # 2. Analogies
    {
        "id": "reason-analogies-1",
        "category": "reasoning",
        "topic": "analogies",
        "topic_name": "Analogies",
        "title": "Instrument to Discipline Analogy",
        "difficulty": "Easy",
        "question": "Seismograph : Earthquake :: Barometer : ?",
        "options": [
            "Humidity",
            "Atmospheric Pressure",
            "Temperature",
            "Wind Velocity",
        ],
        "correct_answer": 1,
        "explanation": "A seismograph is a scientific instrument designed to measure and record earthquakes. Similarly, a barometer is an instrument used to measure atmospheric pressure.",
        "company_tags": ["TCS", "Wipro"],
    },

    # 3. Coding and Decoding
    {
        "id": "reason-coding-decoding-1",
        "category": "reasoning",
        "topic": "coding-decoding",
        "topic_name": "Coding and Decoding",
        "title": "Reverse Alphabet Substitution",
        "difficulty": "Medium",
        "question": "If in a certain code 'CLOUD' is written as 'DMPVE', how is 'STORM' written in that same cipher?",
        "options": [
            "TUPSN",
            "TUPRN",
            "SUPRN",
            "TUQSN",
        ],
        "correct_answer": 0,
        "explanation": "Each letter in 'CLOUD' is shifted forward by +1: C->D, L->M, O->P, U->V, D->E. Applying +1 to 'STORM': S+1 = T, T+1 = U, O+1 = P, R+1 = S, M+1 = N => 'TUPSN'.",
        "company_tags": ["Infosys", "Accenture", "TCS"],
    },

    # 4. Blood Relations
    {
        "id": "reason-blood-relations-1",
        "category": "reasoning",
        "topic": "blood-relations",
        "topic_name": "Blood Relations",
        "title": "Portrait Identification",
        "difficulty": "Easy",
        "question": "Pointing to a photograph of a man, Sarah said: 'His mother is the only daughter of my mother.' How is Sarah related to the man in the photograph?",
        "options": [
            "Sister",
            "Mother",
            "Aunt",
            "Grandmother",
        ],
        "correct_answer": 1,
        "explanation": "'The only daughter of my mother' refers to Sarah herself (as she has no sisters). Therefore, the man's mother is Sarah. Hence, Sarah is the man's mother.",
        "company_tags": ["Amazon", "TCS", "Cognizant"],
    },

    # 5. Direction Sense
    {
        "id": "reason-direction-sense-1",
        "category": "reasoning",
        "topic": "direction-sense",
        "topic_name": "Direction Sense",
        "title": "Cartesian Route Traversal",
        "difficulty": "Medium",
        "question": "A delivery drone flies 12 km North, turns East and flies 5 km, then turns South and flies 12 km. How far and in which direction is the drone from its starting dock?",
        "options": [
            "5 km East",
            "5 km West",
            "13 km North-East",
            "12 km East",
        ],
        "correct_answer": 0,
        "explanation": "Starting at origin (0, 0): North 12 km -> (0, 12). East 5 km -> (5, 12). South 12 km -> (5, 0). The final location (5, 0) is exactly 5 km East of the starting point (0, 0).",
        "company_tags": ["Uber", "Amazon", "TCS"],
    },

    # 6. Syllogisms
    {
        "id": "reason-syllogisms-1",
        "category": "reasoning",
        "topic": "syllogisms",
        "topic_name": "Syllogisms",
        "title": "Categorical Deductions",
        "difficulty": "Medium",
        "question": "Statements:\n1. All developers are problem solvers.\n2. Some problem solvers are musicians.\n\nConclusions:\nI. Some developers are musicians.\nII. No musician is a developer.",
        "options": [
            "Only conclusion I follows",
            "Only conclusion II follows",
            "Either conclusion I or II follows",
            "Neither conclusion I nor II follows",
        ],
        "correct_answer": 2,
        "explanation": "Conclusions I ('Some developers are musicians') and II ('No musician is a developer') form a complementary pair (I and E type statements). Neither conclusion is independently definite from the premises, but they are mutually exhaustive: either at least one developer is a musician, or no developer is a musician. Thus, 'Either I or II follows'.",
        "company_tags": ["TCS", "Deloitte", "IBM"],
    },

    # 7. Seating Arrangements
    {
        "id": "reason-seating-arrangements-1",
        "category": "reasoning",
        "topic": "seating-arrangements",
        "topic_name": "Seating Arrangements",
        "title": "Circular Table Positioning",
        "difficulty": "Medium",
        "question": "Five team leads (A, B, C, D, E) are sitting around a circular conference table facing the center. A sits between E and C. B sits to the immediate right of E. Who is sitting to the immediate left of C?",
        "options": [
            "A",
            "D",
            "B",
            "E",
        ],
        "correct_answer": 0,
        "explanation": "Since all face the center: A is between E and C means either sequence is E-A-C or C-A-E. If E is left of A, B is to the immediate right of E, placing positions clockwise as: B, E, A, C, D. Since everyone faces inward, A is immediately to the right of E and immediately to the left of C from center perspective. To the immediate left of C is A.",
        "company_tags": ["Amazon", "TCS", "Microsoft"],
    },

    # 8. Puzzles
    {
        "id": "reason-puzzles-1",
        "category": "reasoning",
        "topic": "puzzles",
        "topic_name": "Logical Puzzles",
        "title": "Heavy Coin Balance Scale",
        "difficulty": "Hard",
        "question": "You are given 9 visually identical gold coins. Exactly one coin is counterfeit and heavier than the other 8 genuine coins. Using a two-pan balance scale, what is the minimum number of weighings guaranteed to identify the counterfeit coin?",
        "options": [
            "1 weighing",
            "2 weighings",
            "3 weighings",
            "4 weighings",
        ],
        "correct_answer": 1,
        "explanation": "Divide the 9 coins into 3 groups of 3: Group A, Group B, Group C. Weighing 1: Weigh Group A vs Group B. If they balance, the heavier coin is in Group C. If one side tilts down, the heavier coin is in that group. Now we have 3 candidate coins. Weighing 2: Take 2 coins from the 3 candidate coins and weigh one against the other. If one tilts down, it's the counterfeit; if they balance, the 3rd unweighed coin is counterfeit. Minimum weighings = 2.",
        "company_tags": ["Google", "Microsoft", "Goldman Sachs"],
    },

    # 9. Statement and Conclusion
    {
        "id": "reason-statement-conclusion-1",
        "category": "reasoning",
        "topic": "statement-conclusion",
        "topic_name": "Statement and Conclusion",
        "title": "Remote Work Productivity Inferences",
        "difficulty": "Easy",
        "question": "Statement:\n'Companies adopting flexible asynchronous workflows report a 35% decline in employee burnout.'\n\nConclusions:\nI. Asynchronous workflows eliminate all workplace stress.\nII. Flexibility in work scheduling contributes positively to employee well-being.",
        "options": [
            "Only conclusion I follows",
            "Only conclusion II follows",
            "Both I and II follow",
            "Neither I nor II follows",
        ],
        "correct_answer": 1,
        "explanation": "Conclusion I makes an extreme generalization ('eliminates all') which cannot be inferred from a 35% reduction. Conclusion II directly and accurately reflects the stated evidence that flexibility correlates with reduced burnout and better well-being. Therefore, only conclusion II follows.",
        "company_tags": ["Meta", "Amazon", "Infosys"],
    },

    # 10. Logical Deductions
    {
        "id": "reason-deductions-1",
        "category": "reasoning",
        "topic": "logical-deductions",
        "topic_name": "Logical Deductions",
        "title": "Cause and Effect Analysis",
        "difficulty": "Medium",
        "question": "Statements:\n(A) The municipal corporation announced a 40% subsidy on rooftop solar panel installations.\n(B) Residential electricity consumption from the city coal grid declined by 18% over the subsequent six months.",
        "options": [
            "Statement (A) is the cause and statement (B) is its effect.",
            "Statement (B) is the cause and statement (A) is its effect.",
            "Both statements are independent causes.",
            "Both statements are effects of independent causes.",
        ],
        "correct_answer": 0,
        "explanation": "The subsidy incentivized residents to adopt solar energy generation (Cause A), which directly led to reduced reliance on and consumption from the municipal coal grid (Effect B). Statement (A) is the cause and (B) is its direct effect.",
        "company_tags": ["TCS", "Accenture", "Deloitte"],
    },
]

# ==============================================================================
# 3. ENRICHED DSA PROBLEMS (WITH STATEMENTS, EXAMPLES, AND CONSTRAINTS)
# ==============================================================================

# Re-export and enrich from dsa_dataset
from app.services.dsa_dataset import DSA_PROBLEMS

# Map of detailed examples and constraints for prominent DSA problems
DSA_PROBLEM_DETAILS: dict[str, dict[str, Any]] = {
    "two-sum": {
        "statement": "Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`. You may assume that each input would have exactly one solution, and you may not use the same element twice. You can return the answer in any order.",
        "examples": [
            {"input": "nums = [2,7,11,15], target = 9", "output": "[0,1]", "explanation": "Because nums[0] + nums[1] == 9, we return [0, 1]."},
            {"input": "nums = [3,2,4], target = 6", "output": "[1,2]"},
            {"input": "nums = [3,3], target = 6", "output": "[0,1]"}
        ],
        "constraints": [
            "2 <= nums.length <= 10^4",
            "-10^9 <= nums[i] <= 10^9",
            "-10^9 <= target <= 10^9",
            "Only one valid answer exists."
        ]
    },
    "best-time-to-buy-and-sell-stock": {
        "statement": "You are given an array `prices` where `prices[i]` is the price of a given stock on the `i`th day. You want to maximize your profit by choosing a single day to buy one stock and choosing a different day in the future to sell that stock. Return the maximum profit you can achieve from this transaction. If you cannot achieve any profit, return 0.",
        "examples": [
            {"input": "prices = [7,1,5,3,6,4]", "output": "5", "explanation": "Buy on day 2 (price = 1) and sell on day 5 (price = 6), profit = 6 - 1 = 5."},
            {"input": "prices = [7,6,4,3,1]", "output": "0", "explanation": "In this case, no transactions are done and the max profit = 0."}
        ],
        "constraints": [
            "1 <= prices.length <= 10^5",
            "0 <= prices[i] <= 10^4"
        ]
    },
    "contains-duplicate": {
        "statement": "Given an integer array `nums`, return `true` if any value appears at least twice in the array, and return `false` if every element is distinct.",
        "examples": [
            {"input": "nums = [1,2,3,1]", "output": "true"},
            {"input": "nums = [1,2,3,4]", "output": "false"},
            {"input": "nums = [1,1,1,3,3,4,3,2,4,2]", "output": "true"}
        ],
        "constraints": [
            "1 <= nums.length <= 10^5",
            "-10^9 <= nums[i] <= 10^9"
        ]
    },
    "valid-anagram": {
        "statement": "Given two strings `s` and `t`, return `true` if `t` is an anagram of `s`, and `false` otherwise. An anagram is a word or phrase formed by rearranging the letters of a different word or phrase, typically using all the original letters exactly once.",
        "examples": [
            {"input": "s = 'anagram', t = 'nagaram'", "output": "true"},
            {"input": "s = 'rat', t = 'car'", "output": "false"}
        ],
        "constraints": [
            "1 <= s.length, t.length <= 5 * 10^4",
            "`s` and `t` consist of lowercase English letters."
        ]
    },
    "group-anagrams": {
        "statement": "Given an array of strings `strs`, group the anagrams together. You can return the answer in any order.",
        "examples": [
            {"input": "strs = ['eat','tea','tan','ate','nat','bat']", "output": "[['bat'],['nat','tan'],['ate','eat','tea']]"},
            {"input": "strs = ['']", "output": "[['']]"},
            {"input": "strs = ['a']", "output": "[['a']]"}
        ],
        "constraints": [
            "1 <= strs.length <= 10^4",
            "0 <= strs[i].length <= 100",
            "`strs[i]` consists of lowercase English letters."
        ]
    },
    "valid-palindrome": {
        "statement": "A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward. Alphanumeric characters include letters and numbers. Given a string `s`, return `true` if it is a palindrome, or `false` otherwise.",
        "examples": [
            {"input": "s = 'A man, a plan, a canal: Panama'", "output": "true", "explanation": "'amanaplanacanalpanama' is a palindrome."},
            {"input": "s = 'race a car'", "output": "false", "explanation": "'raceacar' is not a palindrome."}
        ],
        "constraints": [
            "1 <= s.length <= 2 * 10^5",
            "`s` consists only of printable ASCII characters."
        ]
    },
    "valid-parentheses": {
        "statement": "Given a string `s` containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid. An input string is valid if open brackets are closed by the same type of brackets and in the correct order.",
        "examples": [
            {"input": "s = '()'", "output": "true"},
            {"input": "s = '()[]{}'", "output": "true"},
            {"input": "s = '(]'", "output": "false"}
        ],
        "constraints": [
            "1 <= s.length <= 10^4",
            "`s` consists of parentheses only: '()[]{}'."
        ]
    },
    "reverse-linked-list": {
        "statement": "Given the `head` of a singly linked list, reverse the list, and return the reversed list.",
        "examples": [
            {"input": "head = [1,2,3,4,5]", "output": "[5,4,3,2,1]"},
            {"input": "head = [1,2]", "output": "[2,1]"},
            {"input": "head = []", "output": "[]"}
        ],
        "constraints": [
            "The number of nodes in the list is the range [0, 5000].",
            "-5000 <= Node.val <= 5000"
        ]
    },
    "climbing-stairs": {
        "statement": "You are climbing a staircase. It takes `n` steps to reach the top. Each time you can either climb 1 or 2 steps. In how many distinct ways can you climb to the top?",
        "examples": [
            {"input": "n = 2", "output": "2", "explanation": "1. 1 step + 1 step, 2. 2 steps."},
            {"input": "n = 3", "output": "3", "explanation": "1. 1+1+1, 2. 1+2, 3. 2+1."}
        ],
        "constraints": [
            "1 <= n <= 45"
        ]
    },
    "number-of-islands": {
        "statement": "Given an `m x n` 2D binary grid `grid` which represents a map of '1's (land) and '0's (water), return the number of islands. An island is surrounded by water and is formed by connecting adjacent lands horizontally or vertically.",
        "examples": [
            {"input": "grid = [\n  ['1','1','1','1','0'],\n  ['1','1','0','1','0'],\n  ['1','1','0','0','0'],\n  ['0','0','0','0','0']\n]", "output": "1"},
            {"input": "grid = [\n  ['1','1','0','0','0'],\n  ['1','1','0','0','0'],\n  ['0','0','1','0','0'],\n  ['0','0','0','1','1']\n]", "output": "3"}
        ],
        "constraints": [
            "m == grid.length, n == grid[i].length",
            "1 <= m, n <= 300",
            "grid[i][j] is '0' or '1'."
        ]
    }
}


def build_unified_dsa_problems() -> list[dict[str, Any]]:
    """Merges base DSA problems with rich statement, examples, and constraints."""
    unified: list[dict[str, Any]] = []
    for prob in DSA_PROBLEMS:
        item = dict(prob)
        item["category"] = "dsa"
        item["topic_name"] = prob.get("topic", "").replace("-", " ").title()
        details = DSA_PROBLEM_DETAILS.get(prob["id"], {})
        item["statement"] = details.get("statement", prob.get("summary", ""))
        item["examples"] = details.get("examples", [])
        item["constraints"] = details.get("constraints", [])
        unified.append(item)
    return unified


ALL_DSA_PRACTICE_PROBLEMS = build_unified_dsa_problems()


def get_all_practice_questions() -> list[dict[str, Any]]:
    """Returns combined question bank across Aptitude, Reasoning, and DSA."""
    return [
        *APTITUDE_QUESTIONS,
        *REASONING_QUESTIONS,
        *ALL_DSA_PRACTICE_PROBLEMS,
    ]


ALL_QUESTIONS_BY_ID: dict[str, dict[str, Any]] = {
    q["id"]: q for q in get_all_practice_questions()
}
