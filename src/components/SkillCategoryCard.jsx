import React from "react";

export default function SkillCategoryCard({ category }) {
  const Icon = category.icon;
  return (
    <article className="skill-card" data-reveal>
      <header className="skill-card-head">
        <div className="skill-card-icon" aria-hidden="true">
          <Icon size={22} strokeWidth={1.5} />
        </div>
        <div className="skill-card-title-group">
          <span className="skill-card-index">{category.number}</span>
          <h3>{category.title}</h3>
        </div>
      </header>
      <ul className="skill-list" aria-label={category.title}>
        {category.skills.map((skill) => (
          <li className="skill-chip" key={skill}>
            {skill}
          </li>
        ))}
      </ul>
    </article>
  );
}
