---
layout: page
permalink: /publications/
title: publications
description: Grouped by type, newest first within each group. Every group except Preprints, Under review and Other went through peer review. Filter by theme, venue, full papers or first author; the counts follow. Hover or tap a badge to see what the venue is.
nav: true
nav_order: 2
---

<!-- _pages/publications.md
     Sections are driven by the `pubtype` field in _bibliography/papers.bib
     (journal | conference | short | workshop | organized | other).
     The under-review list comes from assets/json/resume.json. -->

{% include scholar_metrics.liquid %}

{% include bib_themes.liquid %}

{% include bib_search.liquid %}

<div class="publications">
<div class="pubs-by-type">

{% capture npre %}{% bibliography_count --query @*[pubtype=preprint]* %}{% endcapture %}
{% if npre != "0" %}

<h2 class="pubtype" id="preprints">Preprints <span>{{ npre }} · not yet peer-reviewed</span></h2>
{% bibliography --group_by none --query @*[pubtype=preprint]* %}

{% endif %}

{% assign ur = site.data.resume["under-review"] %}
{% if ur and ur.size > 0 %}

<h2 class="pubtype" id="under-review">Under review <span>{{ ur.size }}</span></h2>
<ol class="bibliography under-review">
{% for u in ur %}
  <li data-themes="{{ u.themes | join: ' ' }}" data-date="{{ u.releaseDate }}" data-pubtype="review" data-first="{% if u.authors.first contains 'Hauke' %}true{% else %}false{% endif %}">
    <div class="row">
      <div class="col col-sm-2 abbr">
        {% if u.arxiv %}<abbr class="badge rounded w-100"><a href="https://arxiv.org/abs/{{ u.arxiv }}">arXiv</a></abbr>{% endif %}
        {% if u.preview %}
          {% assign u_path = u.preview | prepend: '/assets/img/publication_preview/' %}
          {% include figure.liquid loading="eager" path=u_path sizes="200px" class="preview z-depth-1 rounded" alt="" %}
        {% endif %}
      </div>
      <div class="col-sm-8">
        <div class="title">{{ u.name }}</div>
        <div class="author">{% for a in u.authors %}{% if forloop.last and forloop.length > 1 %}and {% endif %}{% if a contains "Hauke" %}<em>{{ a }}</em>{% else %}{{ a }}{% endif %}{% unless forloop.last %}, {% endunless %}{% endfor %}</div>
        <div class="periodical"><em>{{ u.publisher }}</em></div>
        {% if u.arxiv or u.html %}
        <div class="links">
          {% if u.arxiv %}<a href="https://arxiv.org/abs/{{ u.arxiv }}" class="btn btn-sm z-depth-0" role="button">arXiv<span class="sr-only">: {{ u.name }}</span></a>{% endif %}
          {% if u.html %}<a href="{{ u.html }}" class="btn btn-sm z-depth-0" role="button">HTML<span class="sr-only">: {{ u.name }}</span></a>{% endif %}
        </div>
        {% endif %}
      </div>
    </div>
  </li>
{% endfor %}
</ol>
{% endif %}

<h2 class="pubtype" id="journal">Journal articles <span>{% bibliography_count --query @*[pubtype=journal]* %} · peer-reviewed</span></h2>
{% bibliography --group_by none --query @*[pubtype=journal]* %}

<h2 class="pubtype" id="conference">Conference papers <span>{% bibliography_count --query @*[pubtype=conference]* %} · full papers, peer-reviewed</span></h2>
{% bibliography --group_by none --query @*[pubtype=conference]* %}

<h2 class="pubtype" id="short">Short papers, posters &amp; late-breaking work <span>{% bibliography_count --query @*[pubtype=short]* %} · peer-reviewed</span></h2>
{% bibliography --group_by none --query @*[pubtype=short]* %}

<h2 class="pubtype" id="workshop">Workshop papers <span>{% bibliography_count --query @*[pubtype=workshop]* %}</span></h2>
{% bibliography --group_by none --query @*[pubtype=workshop]* %}

<h2 class="pubtype" id="organized">Workshops organized <span>{% bibliography_count --query @*[pubtype=organized]* %} · as co-organizer</span></h2>
{% bibliography --group_by none --query @*[pubtype=organized]* %}

<h2 class="pubtype" id="other">Other <span>{% bibliography_count --query @*[pubtype=other]* %} · thesis, non-archival</span></h2>
{% bibliography --group_by none --query @*[pubtype=other]* %}

</div>
<div class="pubs-by-year" hidden></div>
</div>
