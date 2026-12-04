"""Public task prompts for the four roles in the research workflow."""


def coordinate_research() -> str:
    """Prepare the next assignment within the current human research direction."""
    return ("Read the current objective, resource limit, and the researcher's latest "
            "request. Identify the needed paper, calculation, or decision. Name the "
            "recipient and the materials they can use. Record pending work and the "
            "next assignment so another session can resume from that decision.")


def investigate_question() -> str:
    """Advance an assigned scientific question and return a traceable result."""
    return ("State the model, assumptions, and precise question. Choose the derivation "
            "or calculation that would settle the question. Report the result and "
            "its range of validity, the evidence you used, what a close precedent "
            "already establishes, and the next scientific step. Identify an "
            "informative failure if the proposed approach breaks down.")


def derive_independently() -> str:
    """Derive an independent account from the common starting conditions."""
    return ("Using only the assigned brief and its approved initial evidence, work "
            "out the answer to the open question. Record the argument, conditions, "
            "uncertainties, and evidence locations. Return this independent account "
            "to the coordinator for retention before opening any comparison packet.")


def compare_arguments() -> str:
    """Compare the two accounts after the coordinator releases the original."""
    return ("In the same verifier context, read your retained independent account and "
            "the newly released originating argument. Identify where their reasoning "
            "agrees, where assumptions differ, and which statements require revision. "
            "Refer to both records and preserve the original independent account.")


def audit_direction() -> str:
    """Assess the scientific reason for continuing, narrowing, or closing a line."""
    return ("Read the objective, outstanding actions, method history, and evidence. "
            "If closure is proposed, identify any work still needed to meet the "
            "objective. If effort has narrowed, assess whether the evidence warrants "
            "that focus and which plausible alternative deserves a test. Give the "
            "researcher a recommendation and the scientific reason for it.")


PROMPTS = (coordinate_research, investigate_question, derive_independently,
           compare_arguments, audit_direction)
