From Coq Require Import ZArith List Bool Arith Ring Lia.
Import ListNotations.
Open Scope Z_scope.
Definition monomial := list nat.
Definition poly := list (monomial * Z).
Definition env := nat -> Z.
Fixpoint meval (m:monomial) (v:env) : Z :=
 match m with [] => 1 | a::r => v a * meval r v end.
Fixpoint eval (p:poly) (v:env) : Z :=
 match p with [] => 0 | (m,c)::r => c * meval m v + eval r v end.
Fixpoint ins (n:nat) (m:monomial) : monomial :=
 match m with [] => [n] | a::r => if Nat.leb n a then n::m else a::ins n r end.
Fixpoint merge (m n:monomial) : monomial :=
 match m with [] => n | a::r => ins a (merge r n) end.
Lemma meval_ins : forall n m v, meval (ins n m) v = v n * meval m v.
Proof.
 intros n m; induction m as [|a m IH]; intro v.
 - reflexivity.
 - cbn [ins]. destruct (Nat.leb n a); cbn [meval].
   + reflexivity.
   + rewrite IH. ring.
Qed.
Lemma meval_merge : forall m n v, meval (merge m n) v = meval m v * meval n v.
Proof.
 induction m as [|a m IH]; intros n v; cbn [merge meval].
 - ring.
 - rewrite meval_ins, IH. ring.
Qed.
Fixpoint insert (m:monomial) (c:Z) (p:poly) : poly :=
 match p with [] => [(m,c)] | (n,d)::r =>
 if list_eq_dec Nat.eq_dec m n then (n,c+d)::r else (n,d)::insert m c r end.
Lemma eval_insert : forall p m c v, eval (insert m c p) v = c * meval m v + eval p v.
Proof.
 induction p as [|[n d] p IH]; intros m c v; cbn [insert eval].
 - ring.
 - destruct (list_eq_dec Nat.eq_dec m n) as [E|E]; cbn [eval].
   + subst. ring.
   + rewrite IH. ring.
Qed.
Fixpoint padd (p q:poly) : poly :=
 match p with [] => q | (m,c)::r => insert m c (padd r q) end.
Lemma eval_add : forall p q v, eval (padd p q) v = eval p v + eval q v.
Proof.
 induction p as [|[m c] p IH]; intros q v; cbn [padd eval].
 - ring.
 - rewrite eval_insert, IH. ring.
Qed.
Fixpoint scale (m:monomial) (c:Z) (p:poly) : poly :=
 match p with [] => [] | (n,d)::r => insert (merge m n) (c*d) (scale m c r) end.
Lemma eval_scale : forall p m c v, eval (scale m c p) v = c * meval m v * eval p v.
Proof.
 induction p as [|[n d] p IH]; intros m c v; cbn [scale eval].
 - ring.
 - rewrite eval_insert, meval_merge, IH. ring.
Qed.
Fixpoint pmul (p q:poly) : poly :=
 match p with [] => [] | (m,c)::r => padd (scale m c q) (pmul r q) end.
Lemma eval_mul : forall p q v, eval (pmul p q) v = eval p v * eval q v.
Proof.
 induction p as [|[m c] p IH]; intros q v; cbn [pmul eval].
 - ring.
 - rewrite eval_add, eval_scale, IH. ring.
Qed.
Inductive expr := Lit (z:Z) | Var (n:nat) | Add (a b:expr) | Mul (a b:expr) | Neg (a:expr).
Fixpoint denote (e:expr) (v:env) : Z :=
 match e with Lit z => z | Var n => v n | Add a b => denote a v + denote b v
 | Mul a b => denote a v * denote b v | Neg a => - denote a v end.
Fixpoint normalize (e:expr) : poly :=
 match e with Lit z => [([],z)] | Var n => [([n],1)]
 | Add a b => padd (normalize a) (normalize b)
 | Mul a b => pmul (normalize a) (normalize b)
 | Neg a => scale [] (-1) (normalize a) end.
Theorem normalize_sound : forall e v, eval (normalize e) v = denote e v.
Proof.
 induction e; intro v; cbn [normalize denote eval meval].
 - ring.
 - ring.
 - rewrite eval_add, IHe1, IHe2. reflexivity.
 - rewrite eval_mul, IHe1, IHe2. reflexivity.
 - rewrite eval_scale, IHe. cbn [meval]. ring.
Qed.
Definition zero_poly (p:poly) : bool := forallb (fun t => Z.eqb (snd t) 0) p.
Lemma zero_sound : forall p, zero_poly p = true -> forall v, eval p v = 0.
Proof.
 induction p as [|[m c] p IH]; intros H v; cbn [eval].
 - reflexivity.
 - change ((Z.eqb c 0 && zero_poly p) = true) in H.
   apply andb_true_iff in H as [Hc Hp]. apply Z.eqb_eq in Hc.
   rewrite Hc, (IH Hp v). ring.
Qed.
Definition check (a b:expr) : bool := zero_poly (padd (normalize a) (scale [] (-1) (normalize b))).
Theorem check_sound : forall a b, check a b = true -> forall v, denote a v = denote b v.
Proof.
 intros a b H v. unfold check in H.
 pose proof (zero_sound _ H v) as E.
 rewrite eval_add, eval_scale, !normalize_sound in E. cbn [meval] in E. lia.
Qed.
Print Assumptions normalize_sound.
Print Assumptions check_sound.
