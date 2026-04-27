# DSL Engine Design — Compiler Design Implementation

## 1. Language Specification

### Purpose
A domain-specific language (DSL) for defining **adaptive learning rules**. Teachers write rules that map student performance metrics to content recommendations.

### Example Rules
```dsl
IF score < 50 THEN recommend("basics")
IF topic == "arrays" AND score > 80 THEN recommend("advanced_arrays")
IF completion > 90 AND score > 70 THEN show_next_topic
IF time_spent < 300 THEN recommend("review_material")
IF score >= 50 AND score < 80 THEN recommend("intermediate")
```

---

## 2. Formal Grammar (EBNF)

```ebnf
program     ::= { rule }
rule        ::= "IF" condition "THEN" action
condition   ::= comparison { ("AND" | "OR") comparison }
comparison  ::= IDENTIFIER OPERATOR value
value       ::= NUMBER | STRING
action      ::= IDENTIFIER [ "(" arguments ")" ]
arguments   ::= value { "," value }

OPERATOR    ::= "==" | "!=" | "<" | ">" | "<=" | ">="
IDENTIFIER  ::= [a-zA-Z_][a-zA-Z0-9_]*
NUMBER      ::= [0-9]+ ( "." [0-9]+ )?
STRING      ::= '"' [^"]* '"'
```

---

## 3. Lexical Analysis (Tokenization)

### Token Types

| Token | Pattern | Example |
|-------|---------|---------|
| IF | Keyword | `IF` |
| THEN | Keyword | `THEN` |
| AND | Keyword | `AND` |
| OR | Keyword | `OR` |
| IDENT | `[a-zA-Z_]\w*` | `score`, `topic`, `recommend` |
| NUMBER | `[0-9]+(\.[0-9]+)?` | `50`, `3.14` |
| STRING | `"[^"]*"` | `"arrays"` |
| EQ | `==` | |
| NEQ | `!=` | |
| LT | `<` | |
| GT | `>` | |
| LTE | `<=` | |
| GTE | `>=` | |
| LPAREN | `(` | |
| RPAREN | `)` | |
| COMMA | `,` | |
| NEWLINE | `\n` | Rule delimiter |
| EOF | End of input | |

### Lexer Algorithm
1. Skip whitespace (non-newline)
2. Check for two-character operators (`==`, `!=`, `<=`, `>=`)
3. Check single-character operators and punctuation
4. Scan string literals (double-quoted)
5. Scan numeric literals (integer or decimal)
6. Scan identifiers and match against keyword table
7. Skip comments (lines starting with `#`)

### Token Stream Example

Input: `IF score < 50 THEN recommend("basics")`

Output:
```
Token(IF, "IF")
Token(IDENT, "score")
Token(LT, "<")
Token(NUMBER, 50)
Token(THEN, "THEN")
Token(IDENT, "recommend")
Token(LPAREN, "(")
Token(STRING, "basics")
Token(RPAREN, ")")
```

---

## 4. Parsing (Syntax Analysis)

### Parser Type
**Recursive Descent Parser** — a top-down parser that mirrors the grammar productions as recursive functions.

### AST Node Types

```python
@dataclass
class Comparison:
    identifier: str    # e.g., "score"
    operator: str      # e.g., "<"
    value: Any         # e.g., 50

@dataclass
class BinaryCondition:
    left: Any          # Comparison | BinaryCondition
    operator: str      # "AND" | "OR"
    right: Any         # Comparison | BinaryCondition

@dataclass
class Action:
    name: str          # e.g., "recommend"
    arguments: list    # e.g., ["basics"]

@dataclass
class Rule:
    condition: Any     # root condition node
    action: Action     # what to do when matched

@dataclass
class Program:
    rules: list[Rule]  # sequence of rules
```

### Parse Tree Example

Input: `IF topic == "arrays" AND score > 80 THEN recommend("advanced")`

```
Rule
├── Condition: BinaryCondition(AND)
│   ├── Left: Comparison(topic == "arrays")
│   └── Right: Comparison(score > 80)
└── Action: Action(recommend, ["advanced"])
```

---

## 5. Interpretation (Semantic Analysis + Execution)

### Context
The interpreter receives a **student context dictionary**:
```python
context = {
    "score": 45,
    "topic": "arrays",
    "completion": 80,
    "time_spent": 600
}
```

### Evaluation Algorithm
1. For each Rule in Program:
   a. Evaluate the condition against context
   b. If condition is True, add action to results
2. Return all matched actions

### Condition Evaluation
- **Comparison**: Look up identifier in context, apply operator against value
- **BinaryCondition (AND)**: Both sides must be True
- **BinaryCondition (OR)**: Either side must be True

### Integration Point
The DSL interpreter is called after quiz submission:
```
Student submits quiz → Score calculated → DSL rules loaded from DB
→ Rules compiled (Lexer → Parser → AST) → Interpreter evaluates
against {score, topic, completion, time_spent}
→ Matched actions returned as content recommendations
```

---

## 6. Implementation File

See `backend/dsl_engine.py` for the complete implementation with:
- `Lexer` class (~130 lines)
- `Parser` class (~90 lines)
- `Interpreter` class (~60 lines)
- Self-test with sample rules
