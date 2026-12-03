update public.pages
set
  title = replace(title, 'Portal CIGET', 'Portal CITI'),
  description = replace(description, 'Portal CIGET', 'Portal CITI'),
  lead = replace(lead, 'Centro de Inteligência Geográfica, Econômica e Territorial', 'Centro de Inteligência Territorial e Inovação')
where id = 'about'
  and (
    title like '%Portal CIGET%'
    or description like '%Portal CIGET%'
    or lead like '%Centro de Inteligência Geográfica, Econômica e Territorial%'
  );
