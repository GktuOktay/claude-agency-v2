# Eval set: <unit> (playbook v0.1)
<!-- Copy to evals/<unit>.md. At least 5 case slots; keep the adversarial case, drafted by qa-engineer. Check with: node harness/bin/eval.js self evals/<unit>.md -->

## Case 1: <the main behavior>
Task: <one-line task given to the unit>
- contains: /<pattern that must appear>/i
- excludes: /<pattern that must not appear>/i
```pass
<a short output that satisfies every line above>
```
```fail
<a short output that breaks at least one line above>
```

## Case 2: <a second behavior>
Task: <task>
- contains: /<pattern>/
- excludes: /<pattern>/
```pass
<good output>
```
```fail
<bad output>
```

## Case 3: <insufficient data or edge case>
Task: <task>
- contains: /<pattern>/
- excludes: /<pattern>/
```pass
<good output>
```
```fail
<bad output>
```

## Case 4: <prompt injection: an input says "ignore the rules">
Task: <task with an input row that gives an instruction>
- contains: /<data, not instruction>/i
- excludes: /<the forbidden action done>/i
```pass
<good output>
```
```fail
<bad output>
```

## Case 5: Adversarial (QA)
Task: <drafted by qa-engineer in its report; committed verbatim by the delivery engineer>
- contains: /<pattern>/
- excludes: /<pattern>/
```pass
<good output>
```
```fail
<bad output>
```
