"""
DSL Engine — Compiler Design Implementation
=============================================

A mini domain-specific language for adaptive learning rules.

Grammar (EBNF)
--------------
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

Example rules
-------------
    IF score < 50 THEN recommend("basics")
    IF topic == "arrays" AND score > 80 THEN recommend("advanced_arrays")
    IF completion > 90 AND score > 70 THEN show_next_topic
    IF time_spent < 300 THEN recommend("review_material")

Pipeline:  Source Text  →  Lexer (Tokens)  →  Parser (AST)  →  Interpreter (Actions)
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from enum import Enum, auto
from typing import Any, Dict, List, Optional


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  PHASE 1 — LEXER  (Lexical Analysis / Tokenisation)                 ║
# ╚══════════════════════════════════════════════════════════════════════╝

class TokenType(Enum):
    # Keywords
    IF      = auto()
    THEN    = auto()
    AND     = auto()
    OR      = auto()

    # Literals
    NUMBER  = auto()
    STRING  = auto()

    # Identifiers & operators
    IDENT   = auto()
    EQ      = auto()   # ==
    NEQ     = auto()   # !=
    LT      = auto()   # <
    GT      = auto()   # >
    LTE     = auto()   # <=
    GTE     = auto()   # >=

    # Punctuation
    LPAREN  = auto()
    RPAREN  = auto()
    COMMA   = auto()

    # Meta
    NEWLINE = auto()
    EOF     = auto()


@dataclass
class Token:
    type: TokenType
    value: Any
    line: int = 1
    col: int = 0

    def __repr__(self) -> str:
        return f"Token({self.type.name}, {self.value!r})"


# Keyword map
_KEYWORDS = {
    "IF":   TokenType.IF,
    "THEN": TokenType.THEN,
    "AND":  TokenType.AND,
    "OR":   TokenType.OR,
}


class LexerError(Exception):
    pass


class Lexer:
    """
    Converts raw source text into a stream of tokens.

    Scanning approach:
    - Whitespace is skipped (except newlines, which delimit rules).
    - Two-character operators (==, !=, <=, >=) are checked before single chars.
    - Strings are delimited by double quotes.
    - Numbers support optional decimal points.
    - Identifiers are keywords or generic IDENT tokens.
    """

    def __init__(self, source: str) -> None:
        self.source = source
        self.pos = 0
        self.line = 1
        self.col = 0

    def _peek(self) -> str:
        if self.pos < len(self.source):
            return self.source[self.pos]
        return "\0"

    def _advance(self) -> str:
        ch = self.source[self.pos]
        self.pos += 1
        self.col += 1
        if ch == "\n":
            self.line += 1
            self.col = 0
        return ch

    def tokenize(self) -> List[Token]:
        tokens: List[Token] = []
        while self.pos < len(self.source):
            ch = self._peek()

            # Skip whitespace (non-newline)
            if ch in (" ", "\t", "\r"):
                self._advance()
                continue

            # Newline → rule delimiter
            if ch == "\n":
                self._advance()
                tokens.append(Token(TokenType.NEWLINE, "\\n", self.line, self.col))
                continue

            # Two-character operators
            if ch == "=" and self.pos + 1 < len(self.source) and self.source[self.pos + 1] == "=":
                tokens.append(Token(TokenType.EQ, "==", self.line, self.col))
                self._advance(); self._advance()
                continue
            if ch == "!" and self.pos + 1 < len(self.source) and self.source[self.pos + 1] == "=":
                tokens.append(Token(TokenType.NEQ, "!=", self.line, self.col))
                self._advance(); self._advance()
                continue
            if ch == "<" and self.pos + 1 < len(self.source) and self.source[self.pos + 1] == "=":
                tokens.append(Token(TokenType.LTE, "<=", self.line, self.col))
                self._advance(); self._advance()
                continue
            if ch == ">" and self.pos + 1 < len(self.source) and self.source[self.pos + 1] == "=":
                tokens.append(Token(TokenType.GTE, ">=", self.line, self.col))
                self._advance(); self._advance()
                continue

            # Single-character operators / punctuation
            if ch == "<":
                tokens.append(Token(TokenType.LT, "<", self.line, self.col))
                self._advance(); continue
            if ch == ">":
                tokens.append(Token(TokenType.GT, ">", self.line, self.col))
                self._advance(); continue
            if ch == "(":
                tokens.append(Token(TokenType.LPAREN, "(", self.line, self.col))
                self._advance(); continue
            if ch == ")":
                tokens.append(Token(TokenType.RPAREN, ")", self.line, self.col))
                self._advance(); continue
            if ch == ",":
                tokens.append(Token(TokenType.COMMA, ",", self.line, self.col))
                self._advance(); continue

            # String literal
            if ch == '"':
                tokens.append(self._read_string())
                continue

            # Number literal
            if ch.isdigit():
                tokens.append(self._read_number())
                continue

            # Identifier / keyword
            if ch.isalpha() or ch == "_":
                tokens.append(self._read_identifier())
                continue

            # Comment (# line comment)
            if ch == "#":
                while self.pos < len(self.source) and self._peek() != "\n":
                    self._advance()
                continue

            raise LexerError(
                f"Unexpected character '{ch}' at line {self.line}, col {self.col}"
            )

        tokens.append(Token(TokenType.EOF, None, self.line, self.col))
        return tokens

    def _read_string(self) -> Token:
        self._advance()  # skip opening "
        start = self.pos
        while self.pos < len(self.source) and self._peek() != '"':
            self._advance()
        value = self.source[start:self.pos]
        if self.pos < len(self.source):
            self._advance()  # skip closing "
        return Token(TokenType.STRING, value, self.line, self.col)

    def _read_number(self) -> Token:
        start = self.pos
        while self.pos < len(self.source) and (self._peek().isdigit() or self._peek() == "."):
            self._advance()
        raw = self.source[start:self.pos]
        value = float(raw) if "." in raw else int(raw)
        return Token(TokenType.NUMBER, value, self.line, self.col)

    def _read_identifier(self) -> Token:
        start = self.pos
        while self.pos < len(self.source) and (self._peek().isalnum() or self._peek() == "_"):
            self._advance()
        word = self.source[start:self.pos]
        tok_type = _KEYWORDS.get(word.upper(), TokenType.IDENT)
        return Token(tok_type, word, self.line, self.col)


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  PHASE 2 — AST NODE DEFINITIONS                                     ║
# ╚══════════════════════════════════════════════════════════════════════╝

@dataclass
class Comparison:
    """AST node: identifier OP value"""
    identifier: str
    operator: str          # ==, !=, <, >, <=, >=
    value: Any             # int | float | str


@dataclass
class BinaryCondition:
    """AST node: left AND/OR right"""
    left: Any              # Comparison | BinaryCondition
    operator: str          # "AND" | "OR"
    right: Any             # Comparison | BinaryCondition


@dataclass
class Action:
    """AST node: function call or bare identifier"""
    name: str
    arguments: List[Any] = field(default_factory=list)


@dataclass
class Rule:
    """AST node: IF condition THEN action"""
    condition: Any         # Comparison | BinaryCondition
    action: Action
    source: str = ""       # Original rule text for display


@dataclass
class Program:
    """AST root: sequence of rules"""
    rules: List[Rule] = field(default_factory=list)


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  PHASE 3 — PARSER  (Syntax Analysis → AST)                          ║
# ╚══════════════════════════════════════════════════════════════════════╝

class ParseError(Exception):
    pass


class Parser:
    """
    Recursive-descent parser that transforms a token stream into an AST.

    Grammar implementation:
        parse_program  →  parse_rule*
        parse_rule     →  IF parse_condition THEN parse_action
        parse_condition→  parse_comparison ( (AND|OR) parse_comparison )*
        parse_comparison → IDENT OP value
        parse_action   →  IDENT ( LPAREN parse_args RPAREN )?
        parse_args     →  value ( COMMA value )*
    """

    def __init__(self, tokens: List[Token]) -> None:
        self.tokens = tokens
        self.pos = 0

    def _current(self) -> Token:
        if self.pos < len(self.tokens):
            return self.tokens[self.pos]
        return Token(TokenType.EOF, None)

    def _consume(self, expected: TokenType) -> Token:
        tok = self._current()
        if tok.type != expected:
            raise ParseError(
                f"Expected {expected.name}, got {tok.type.name} "
                f"('{tok.value}') at line {tok.line}"
            )
        self.pos += 1
        return tok

    def _match(self, *types: TokenType) -> bool:
        return self._current().type in types

    def _skip_newlines(self) -> None:
        while self._match(TokenType.NEWLINE):
            self.pos += 1

    # ── Grammar rules ─────────────────────────────────────────────────

    def parse(self) -> Program:
        program = Program()
        self._skip_newlines()
        while not self._match(TokenType.EOF):
            program.rules.append(self._parse_rule())
            self._skip_newlines()
        return program

    def _parse_rule(self) -> Rule:
        self._consume(TokenType.IF)
        condition = self._parse_condition()
        self._consume(TokenType.THEN)
        action = self._parse_action()
        return Rule(condition=condition, action=action)

    def _parse_condition(self) -> Any:
        left = self._parse_comparison()
        while self._match(TokenType.AND, TokenType.OR):
            op_tok = self._current()
            self.pos += 1
            right = self._parse_comparison()
            left = BinaryCondition(left=left, operator=op_tok.value.upper(), right=right)
        return left

    def _parse_comparison(self) -> Comparison:
        ident_tok = self._consume(TokenType.IDENT)

        # Operator
        op_map = {
            TokenType.EQ: "==", TokenType.NEQ: "!=",
            TokenType.LT: "<",  TokenType.GT: ">",
            TokenType.LTE: "<=", TokenType.GTE: ">=",
        }
        op_tok = self._current()
        if op_tok.type not in op_map:
            raise ParseError(
                f"Expected operator, got {op_tok.type.name} at line {op_tok.line}"
            )
        self.pos += 1

        # Value
        val_tok = self._current()
        if val_tok.type not in (TokenType.NUMBER, TokenType.STRING):
            raise ParseError(
                f"Expected value, got {val_tok.type.name} at line {val_tok.line}"
            )
        self.pos += 1

        return Comparison(
            identifier=ident_tok.value,
            operator=op_map[op_tok.type],
            value=val_tok.value,
        )

    def _parse_action(self) -> Action:
        name_tok = self._consume(TokenType.IDENT)
        args: list = []
        if self._match(TokenType.LPAREN):
            self.pos += 1  # consume (
            if not self._match(TokenType.RPAREN):
                args = self._parse_args()
            self._consume(TokenType.RPAREN)
        return Action(name=name_tok.value, arguments=args)

    def _parse_args(self) -> list:
        args = [self._parse_value()]
        while self._match(TokenType.COMMA):
            self.pos += 1
            args.append(self._parse_value())
        return args

    def _parse_value(self) -> Any:
        tok = self._current()
        if tok.type in (TokenType.NUMBER, TokenType.STRING):
            self.pos += 1
            return tok.value
        raise ParseError(f"Expected value, got {tok.type.name}")


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  PHASE 4 — INTERPRETER  (AST Evaluation)                            ║
# ╚══════════════════════════════════════════════════════════════════════╝

class InterpreterError(Exception):
    pass


class Interpreter:
    """
    Walks the AST and evaluates rules against a student context dict.

    Context example:
        {"score": 45, "topic": "arrays", "completion": 80, "time_spent": 600}

    Returns a list of actions whose conditions matched.
    """

    def evaluate(self, program: Program, context: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Evaluate all rules against context, return matched actions."""
        matched: List[Dict[str, Any]] = []
        for rule in program.rules:
            if self._eval_condition(rule.condition, context):
                action_dict = {
                    "action": rule.action.name,
                    "arguments": rule.action.arguments,
                    "matched_rule": self._rule_to_str(rule),
                }
                matched.append(action_dict)
        return matched

    def _eval_condition(self, node: Any, ctx: Dict[str, Any]) -> bool:
        if isinstance(node, Comparison):
            return self._eval_comparison(node, ctx)
        if isinstance(node, BinaryCondition):
            left = self._eval_condition(node.left, ctx)
            right = self._eval_condition(node.right, ctx)
            if node.operator == "AND":
                return left and right
            return left or right
        raise InterpreterError(f"Unknown condition node: {type(node)}")

    def _eval_comparison(self, comp: Comparison, ctx: Dict[str, Any]) -> bool:
        actual = ctx.get(comp.identifier)
        if actual is None:
            return False

        expected = comp.value
        op = comp.operator

        # Type coercion: if comparing string-typed context value with number
        try:
            if isinstance(expected, (int, float)) and isinstance(actual, str):
                actual = float(actual)
            if isinstance(actual, (int, float)) and isinstance(expected, str):
                expected = float(expected)
        except (ValueError, TypeError):
            pass

        if op == "==":  return actual == expected
        if op == "!=":  return actual != expected
        if op == "<":   return actual < expected
        if op == ">":   return actual > expected
        if op == "<=":  return actual <= expected
        if op == ">=":  return actual >= expected
        raise InterpreterError(f"Unknown operator: {op}")

    @staticmethod
    def _rule_to_str(rule: Rule) -> str:
        """Reconstruct readable rule text from AST."""
        def cond_str(c: Any) -> str:
            if isinstance(c, Comparison):
                val = f'"{c.value}"' if isinstance(c.value, str) else c.value
                return f"{c.identifier} {c.operator} {val}"
            if isinstance(c, BinaryCondition):
                return f"{cond_str(c.left)} {c.operator} {cond_str(c.right)}"
            return "?"

        args = ", ".join(
            f'"{a}"' if isinstance(a, str) else str(a)
            for a in rule.action.arguments
        )
        action_str = (
            f"{rule.action.name}({args})" if args
            else rule.action.name
        )
        return f"IF {cond_str(rule.condition)} THEN {action_str}"


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  PUBLIC API — Convenience functions                                  ║
# ╚══════════════════════════════════════════════════════════════════════╝

def compile_rules(source: str) -> Program:
    """Lex + Parse source text → AST (Program)."""
    tokens = Lexer(source).tokenize()
    return Parser(tokens).parse()


def evaluate_rules(source: str, context: Dict[str, Any]) -> List[Dict[str, Any]]:
    """One-shot: compile + evaluate rules against context."""
    program = compile_rules(source)
    return Interpreter().evaluate(program, context)


def tokenize_rules(source: str) -> List[Dict[str, Any]]:
    """Return token stream (useful for frontend syntax highlighting)."""
    tokens = Lexer(source).tokenize()
    return [{"type": t.type.name, "value": t.value, "line": t.line, "col": t.col} for t in tokens]


# ── Quick self-test ───────────────────────────────────────────────────
if __name__ == "__main__":
    rules_src = """
IF score < 50 THEN recommend("basics")
IF topic == "arrays" AND score > 80 THEN recommend("advanced_arrays")
IF completion > 90 AND score > 70 THEN show_next_topic
IF time_spent < 300 THEN recommend("review_material")
IF score >= 50 AND score < 80 THEN recommend("intermediate")
"""
    ctx = {"score": 45, "topic": "arrays", "completion": 30, "time_spent": 200}
    print("== Tokens ==")
    for t in Lexer(rules_src).tokenize():
        if t.type != TokenType.NEWLINE:
            print(f"  {t}")

    print("\n== AST ==")
    prog = compile_rules(rules_src)
    for r in prog.rules:
        print(f"  Rule: {Interpreter._rule_to_str(r)}")

    print(f"\n== Evaluation (context={ctx}) ==")
    actions = evaluate_rules(rules_src, ctx)
    for a in actions:
        print(f"  [MATCH] {a['matched_rule']}  ->  {a['action']}({a['arguments']})")
